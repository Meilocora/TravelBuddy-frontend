import { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spending, SpendingCategory, Stage } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { formatAmount, parseDate } from '../../../utils';
import { useIsOffline } from '../../../utils/offline/connectivity';
import EmptyState from './EmptyState';

interface SpendingsTabProps {
  stage: Stage;
  onAdd: () => void;
  onEdit: (spendingId: number) => void;
}

interface CostGroup {
  label: string;
  color: string;
  amount: number;
}

const chart = GlobalStyles.chart;

/** Display name and colour of each spending category. */
const CATEGORY_STYLE: { [category: string]: { label: string; color: string } } =
  {
    [SpendingCategory.acommodation]: { label: 'Stay', color: chart[0] },
    [SpendingCategory.transportation]: { label: 'Transport', color: chart[3] },
    [SpendingCategory.activities]: { label: 'Activities', color: chart[2] },
    [SpendingCategory.dine_out]: { label: 'Dine out', color: chart[1] },
    [SpendingCategory.basic_needs]: { label: 'Basic needs', color: chart[5] },
    [SpendingCategory.souvenirs]: { label: 'Souvenirs', color: chart[4] },
    [SpendingCategory.other]: { label: 'Other', color: chart[6] },
  };

function categoryStyle(category: string) {
  return CATEGORY_STYLE[category] ?? CATEGORY_STYLE[SpendingCategory.other];
}

/**
 * The stage's costs as the backend sums them up: the stay, the arrival,
 * the activities and the spendings, grouped by category.
 */
function groupCosts(stage: Stage, spendings: Spending[]): CostGroup[] {
  const totals: { [category: string]: number } = {};
  function add(category: string, amount: number) {
    totals[category] = (totals[category] ?? 0) + (amount || 0);
  }
  add(SpendingCategory.acommodation, stage.accommodation?.costs ?? 0);
  for (const transportation of stage.transportations ?? []) {
    add(SpendingCategory.transportation, transportation.transportation_costs);
  }
  for (const activity of stage.activities ?? []) {
    add(SpendingCategory.activities, activity.costs);
  }
  for (const spending of spendings) {
    add(
      CATEGORY_STYLE[spending.category]
        ? spending.category
        : SpendingCategory.other,
      spending.amount,
    );
  }
  return Object.keys(CATEGORY_STYLE)
    .filter((category) => totals[category] > 0)
    .map((category) => ({ ...CATEGORY_STYLE[category], amount: totals[category] }));
}

/** Budget at a glance, then the single spendings by day, newest first. */
const SpendingsTab: React.FC<SpendingsTabProps> = ({
  stage,
  onAdd,
  onEdit,
}): ReactElement => {
  const isOffline = useIsOffline();
  const spendings = stage.costs.spendings ?? [];
  const { budget, spent_money, money_exceeded } = stage.costs;
  const groups = groupCosts(stage, spendings);
  const scale = Math.max(budget, spent_money, 1);
  const difference = budget - spent_money;

  const byDate = [...spendings].sort(
    (a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime(),
  );
  const days: { date: string; items: Spending[] }[] = [];
  for (const spending of byDate) {
    const last = days[days.length - 1];
    if (last && last.date === spending.date) {
      last.items.push(spending);
    } else {
      days.push({ date: spending.date, items: [spending] });
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.totalRow}>
          <Text style={[styles.total, money_exceeded && styles.danger]}>
            {formatAmount(spent_money)}
          </Text>
          <Text style={styles.totalNote}>
            of {formatAmount(budget)} ·{' '}
            <Text style={money_exceeded ? styles.dangerBold : undefined}>
              {money_exceeded
                ? `${formatAmount(-difference)} over`
                : `${formatAmount(difference)} left`}
            </Text>
          </Text>
        </View>
        <View style={styles.bar}>
          {groups.map((group) => (
            <View
              key={group.label}
              style={{
                width: `${(group.amount / scale) * 100}%`,
                backgroundColor: group.color,
              }}
            />
          ))}
        </View>
        {groups.length > 0 && (
          <View style={styles.legend}>
            {groups.map((group) => (
              <View key={group.label} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: group.color }]}
                />
                <Text style={styles.legendLabel}>{group.label}</Text>
                <Text style={styles.legendAmount}>
                  {formatAmount(group.amount)}
                </Text>
              </View>
            ))}
          </View>
        )}
        <Text style={styles.hint}>
          Stay, arrival and activities count from their own entries.
        </Text>
      </View>

      {days.length === 0 ? (
        <EmptyState
          text='No spendings yet. Note what you pay on the way.'
          actionLabel='+ Add'
          onAction={onAdd}
          disabled={isOffline}
        />
      ) : (
        days.map((day) => (
          <View key={day.date} style={styles.day}>
            <Text style={styles.dayTitle}>{day.date}</Text>
            <View style={styles.listCard}>
              {day.items.map((spending, index) => {
                const style = categoryStyle(spending.category);
                return (
                  <Pressable
                    key={spending.id}
                    onPress={() => onEdit(spending.id!)}
                    disabled={isOffline}
                    accessibilityRole='button'
                    accessibilityLabel={`${spending.name}, ${formatAmount(spending.amount)}. Edit`}
                    style={({ pressed }) => [
                      styles.row,
                      index > 0 && styles.rowDivider,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View
                      style={[styles.rowDot, { backgroundColor: style.color }]}
                    />
                    <View style={styles.rowText}>
                      <Text style={styles.rowName} numberOfLines={1}>
                        {spending.name}
                      </Text>
                      <Text style={styles.rowCategory}>{style.label}</Text>
                    </View>
                    <Text style={styles.rowAmount}>
                      {formatAmount(spending.amount)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    gap: 10,
    padding: 16,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  total: {
    fontSize: 26,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  totalNote: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  danger: {
    color: GlobalStyles.colors.danger,
  },
  dangerBold: {
    fontWeight: '700',
    color: GlobalStyles.colors.danger,
  },
  bar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendLabel: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  legendAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  hint: {
    fontSize: 11,
    color: GlobalStyles.colors.inkMuted,
  },
  day: {
    gap: 6,
  },
  dayTitle: {
    marginLeft: 4,
    fontSize: 13,
    fontWeight: '800',
    color: GlobalStyles.colors.primaryText,
  },
  listCard: {
    paddingVertical: 2,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
  },
  rowPressed: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  rowDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  rowText: {
    flex: 1,
  },
  rowName: {
    fontSize: 14,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  rowCategory: {
    fontSize: 11,
    color: GlobalStyles.colors.inkMuted,
  },
  rowAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
});

export default SpendingsTab;
