import { ReactElement, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../../constants/styles';
import { AiFeature, Icons } from '../../models';
import { AiModelChoice } from '../../hooks/useAiModel';

/** A rough cost as shown next to a model, e.g. "about 16 ¢" or "about $1.20". */
export function formatEstimate(costUsd: number): string {
  if (costUsd < 0.01) {
    return 'under 1 ¢';
  }
  if (costUsd < 1) {
    return `about ${Math.round(costUsd * 100)} ¢`;
  }
  return `about $${costUsd.toFixed(2)}`;
}

/**
 * Real requests the backend needs before it calibrates the estimates with
 * them (`MIN_CALIBRATION_REQUESTS` in its `ai_models`); below that they
 * come from list prices alone.
 */
const MIN_CALIBRATION_REQUESTS = 3;

/** What the estimates rest on, for the picker's sheet. */
export function estimateBasis(requests: number | undefined): string {
  if (requests === undefined || requests < MIN_CALIBRATION_REQUESTS) {
    return (
      'from list prices for now; they get more accurate once a few ' +
      'requests were made'
    );
  }
  return `from the last ${requests} real requests`;
}

interface AiModelPickerProps {
  feature: AiFeature;
  choice: AiModelChoice;
  /** What one request is called here, e.g. "search" or "check". */
  requestName: string;
  disabled?: boolean;
}

/**
 * Shows which Claude model a feature uses and opens a sheet to pick
 * another, most capable first, each with a comment and a rough cost.
 * Shows nothing until the models are loaded; requests then use the
 * backend's default.
 */
const AiModelPicker: React.FC<AiModelPickerProps> = ({
  feature,
  choice,
  requestName,
  disabled = false,
}): ReactElement | null => {
  const [open, setOpen] = useState(false);
  const { catalog, effectiveModel, setModel } = choice;
  const featureModels = catalog?.features[feature];

  if (!catalog || !featureModels) {
    return null;
  }

  const current = catalog.models.find((item) => item.id === effectiveModel);
  const currentCost = effectiveModel
    ? featureModels.estimatedCostUsd[effectiveModel]
    : undefined;

  function select(modelId: string) {
    setModel(modelId);
    setOpen(false);
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        style={({ pressed }) => [
          styles.field,
          pressed && styles.fieldPressed,
          disabled && styles.disabled,
        ]}
        accessibilityRole='button'
        accessibilityLabel='Choose AI model'
      >
        <View style={styles.fieldText}>
          <Text style={styles.fieldLabel}>AI model</Text>
          <Text style={styles.fieldValue} numberOfLines={1}>
            {current?.name ?? 'Default'}
            {currentCost !== undefined &&
              ` · ${formatEstimate(currentCost)} per ${requestName}`}
          </Text>
        </View>
        <Ionicons
          name={Icons.chevronDown}
          size={20}
          color={GlobalStyles.colors.inkMuted}
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType='fade'
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityLabel='Close'
        >
          {/* Presses inside the sheet must not close it */}
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.handle} />
            <Text style={styles.title}>Choose AI model</Text>
            <Text style={styles.subtitle}>
              Most capable first. Costs are rough estimates per {requestName},{' '}
              {estimateBasis(featureModels.estimateBasedOnRequests)}. The real
              cost is shown afterwards.
            </Text>
            <ScrollView>
              {catalog.models.map((item) => {
                const isSelected = item.id === effectiveModel;
                const cost = featureModels.estimatedCostUsd[item.id];
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => select(item.id)}
                    style={({ pressed }) => [
                      styles.option,
                      isSelected && styles.optionSelected,
                      pressed && styles.fieldPressed,
                    ]}
                    accessibilityRole='radio'
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={item.name}
                  >
                    <Ionicons
                      name={isSelected ? Icons.checkmarkFilled : Icons.circle}
                      size={22}
                      color={
                        isSelected
                          ? GlobalStyles.colors.primary
                          : GlobalStyles.colors.inkMuted
                      }
                    />
                    <View style={styles.optionText}>
                      <View style={styles.optionHeader}>
                        <Text style={styles.optionName}>{item.name}</Text>
                        {item.id === featureModels.default && (
                          <Text style={styles.badge}>Default</Text>
                        )}
                      </View>
                      <Text style={styles.optionDescription}>
                        {item.description}
                      </Text>
                    </View>
                    {cost !== undefined && (
                      <Text style={styles.optionCost}>
                        {formatEstimate(cost)}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  field: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
  },
  fieldPressed: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  disabled: {
    opacity: 0.4,
  },
  fieldText: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  fieldValue: {
    fontSize: 15,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(16, 32, 43, 0.45)',
  },
  sheet: {
    maxHeight: '80%',
    backgroundColor: GlobalStyles.colors.surface,
    borderTopLeftRadius: GlobalStyles.radius.lg,
    borderTopRightRadius: GlobalStyles.radius.lg,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: GlobalStyles.colors.line,
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  subtitle: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
    marginTop: 4,
    marginBottom: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: GlobalStyles.radius.md,
  },
  optionSelected: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionName: {
    fontSize: 16,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: GlobalStyles.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.primarySoft,
    overflow: 'hidden',
  },
  optionDescription: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  optionCost: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
});

export default AiModelPicker;
