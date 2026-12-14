/**
 * Lagoon palette. Use the semantic names; the values are the only place
 * where a color is defined.
 */
export const GlobalStyles = {
  colors: {
    // Neutrals
    bg: '#F4F6F7',
    surface: '#FFFFFF',
    surfaceMuted: '#EEF2F3',
    surfaceMutedSemi: '#EEF2F3cc',
    line: '#D3DCE0',
    ink: '#10202B',
    inkMuted: '#5A6B77',

    // Primary (teal)
    primary: '#0F766E',
    onPrimary: '#FFFFFF',
    primarySoft: '#E3F4F1',
    primarySoftSemi: '#E3F4F1cc',
    primaryBg: '#CBEAE5',
    primaryBgSemi: '#CBEAE5cc',
    primaryText: '#0B5A54',
    primaryDark: '#0B4F4A',

    // Accent (coral): countdowns, favorites, things that need attention
    accent: '#E8603C',
    onAccent: '#FFFFFF',
    accentSoft: '#FDE6DE',
    accentText: '#A33A1C',

    // Status
    danger: '#C62828',
    dangerSoft: '#FDE2E1',
    dangerDark: '#8E1B1B',
    success: '#1F8A5B',

    // Semantic icons
    favorite: '#E8603C',
    visited: '#0F766E',
    edit: '#5A6B77',
  },
  /** Categorical colors for charts, in a fixed order. */
  chart: [
    '#0F766E',
    '#E8603C',
    '#E0A526',
    '#3B82C4',
    '#8E5BA8',
    '#7BAF8E',
    '#7A8A96',
  ],
  radius: {
    sm: 8,
    md: 12,
    lg: 20,
    pill: 999,
  },
  /** Soft elevation for cards: no borders, a light shadow. */
  shadow: {
    card: {
      shadowColor: '#10202B',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 3,
    },
    raised: {
      shadowColor: '#10202B',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 10,
    },
  },
};

export const lightMapStyle = [
  {
    elementType: 'geometry',
    stylers: [{ color: '#f5f5f5' }],
  },
  {
    elementType: 'labels.icon',
    stylers: [{ visibility: 'off' }],
  },

  {
    elementType: 'geometry',
    stylers: [
      {
        color: '#f5f0e8',
      },
    ],
  },
  {
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#3d3d3d',
      },
    ],
  },
  {
    elementType: 'labels.text.stroke',
    stylers: [
      {
        color: '#ffffff',
      },
    ],
  },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [
      {
        color: '#d4c4bd',
      },
    ],
  },
  {
    featureType: 'administrative.land_parcel',
    elementType: 'geometry.stroke',
    stylers: [
      {
        color: '#e8e0d5',
      },
    ],
  },
  {
    featureType: 'administrative.land_parcel',
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#9e9e9e',
      },
    ],
  },
  {
    featureType: 'landscape.natural',
    elementType: 'geometry',
    stylers: [
      {
        color: '#e8e8d8',
      },
    ],
  },
  {
    featureType: 'poi',
    elementType: 'geometry',
    stylers: [
      {
        color: '#e8e8d8',
      },
    ],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#888888',
      },
    ],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry.fill',
    stylers: [
      {
        color: '#c8e6c9',
      },
    ],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#558b2f',
      },
    ],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [
      {
        color: '#ffffff',
      },
    ],
  },
  {
    featureType: 'road.arterial',
    elementType: 'geometry',
    stylers: [
      {
        color: '#fdfcf8',
      },
    ],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [
      {
        color: '#f8c967',
      },
    ],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [
      {
        color: '#e9bc62',
      },
    ],
  },
  {
    featureType: 'road.highway.controlled_access',
    elementType: 'geometry',
    stylers: [
      {
        color: '#e98d58',
      },
    ],
  },
  {
    featureType: 'road.highway.controlled_access',
    elementType: 'geometry.stroke',
    stylers: [
      {
        color: '#db8555',
      },
    ],
  },
  {
    featureType: 'road.local',
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#757575',
      },
    ],
  },
  {
    featureType: 'transit.line',
    elementType: 'geometry',
    stylers: [
      {
        color: '#e8e8d8',
      },
    ],
  },
  {
    featureType: 'transit.line',
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#888888',
      },
    ],
  },
  {
    featureType: 'transit.line',
    elementType: 'labels.text.stroke',
    stylers: [
      {
        color: '#f5f5f5',
      },
    ],
  },
  {
    featureType: 'transit.station',
    elementType: 'geometry',
    stylers: [
      {
        color: '#e8e8d8',
      },
    ],
  },
  {
    featureType: 'water',
    elementType: 'geometry.fill',
    stylers: [
      {
        color: '#b3e5fc',
      },
    ],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [
      {
        color: '#616161',
      },
    ],
  },
];
