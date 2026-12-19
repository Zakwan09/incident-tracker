// Chart colors, checked with the palette validator (colour-blind separation and contrast).
// Categorical slots: blue then orange. Orange is under 3:1 on white, so every chart that uses it
// also has a legend, a direct label and a table view; color never carries meaning alone.
export const SERIES = {
  reported: '#257de0',
  resolved: '#f47230',
};

// Severity is ordered, so it uses one hue from dark (most severe) to light. Validated as an ordinal ramp.
export const SEVERITY_RAMP = { P1: '#0f4a96', P2: '#2370cd', P3: '#519ced', P4: '#84b9f3' };

export const SINGLE_SERIES = '#257de0';

// Recessive chrome: hairline grid, secondary text.
export const GRID = '#e2e8f0';
export const AXIS_TEXT = '#64748b';
