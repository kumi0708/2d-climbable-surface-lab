// 色の段は暗い側から明るい側へ。ROCKS はラボの岩の種類にもなる
export const ROCKS = {
  slate: { ramp: ['#131a36', '#1d2a50', '#2a3f6c', '#3a5686', '#4e71a0', '#6b90b9', '#92b5d1', '#c6dfe9'], moss: null, crack: 1 },
  moss: { ramp: ['#0b1a22', '#122b30', '#1d3f3d', '#2f5549', '#4a6d56', '#6d8a68', '#98ab82', '#ccd3a8'], moss: ['#0d2a24', '#164231', '#235c38', '#37783d', '#559646', '#82b554', '#b8d46f'], crack: 0.9 },
  sand: { ramp: ['#4a2430', '#6e3a34', '#95573c', '#b97b4b', '#d49d60', '#e8bd7e', '#f5d9a4', '#fff0cd'], moss: null, crack: 1 },
  night: { ramp: ['#080a20', '#0f1536', '#19224e', '#263368', '#374984', '#4f659f', '#7389ba', '#a6b9d8'], moss: null, crack: 1.1 },
};
export const LEAF = {
  green: ['#123524', '#1f5a30', '#38803a', '#65ab45', '#a6d45c'], red: ['#3d0a26', '#a3223f', '#e34b4a', '#ff8763', '#ffd0a0'],
  pine: ['#0b2431', '#113c3e', '#1c5747', '#33764c', '#5f9a55', '#a0c268'], tree: ['#0d2b2c', '#154636', '#23663c', '#3f8842', '#74ac4c', '#b9d364'], night: ['#070c22', '#0c1937', '#15294e', '#234068', '#3e6286', '#87a9c0'],
};
export const BARK = ['#24141f', '#40252b', '#643d35', '#8d5f45', '#b98a5e'];
export const THEMES = {
  dawn: { sky: ['#3b5fa8', '#5f8dc9', '#8fb9dd', '#c4dadd', '#f3dfc0', '#ffcf9c', '#ffb88c'], sun: [0.74, 0.44, '#fff6d8', '#ffdf9a'], hills: [['#8fa9cf', '#a9c0dc', '#e9ecf0', '#ffffff'], ['#6484b4', '#7c9cc6', '#a4bfda', '#dbe7ee'], ['#3f6490', '#4f7aa3', '#6b97b5', '#94b9c7']], cloud: ['#d9a7ac', '#f2c6b4', '#ffe3c6', '#fffaea'], haze: '#ffd9b0',
    ledge: ['#1d4a3a', '#2d6b3e', '#4b9146', '#7db84f', '#bfe06c'], earth: ['#3a2738', '#5a3a41', '#83584a'], tree: 'pine', dark: [170, 178, 212], glow: [58, 40, 8], shaft: '#ffe9b0' },
  valley: { sky: ['#12454f', '#1f6462', '#3a8874', '#68ab86', '#a3cb98', '#d8e6b0', '#f2f3cc'], sun: [0.6, 0.2, '#fffde0', '#eaf7b8'], hills: [['#6fae98', '#83bfa1', '#9bcfac', '#b5dcb8'], ['#3f8079', '#4c9282', '#5fa68b', '#79b996'], ['#1f5558', '#28665f', '#357966', '#478d70']], cloud: ['#8fc3a4', '#b1d6b0', '#d3e8c2', '#f1f8da'], haze: '#c8e6b8',
    ledge: ['#123b2c', '#1e5c34', '#388040', '#69a849', '#acd460'], earth: ['#1b2429', '#2f3a35', '#4a5342'], tree: 'tree', dark: [158, 176, 186], glow: [52, 48, 10], shaft: '#f6ffc0' },
  storm: { sky: ['#0a0d2c', '#111947', '#1b2a63', '#2a4482', '#41659d', '#6a8db5', '#9db6c6'], moon: [0.7, 0.24], hills: [['#2a4076', '#385389', '#8fa8cb', '#cddbea'], ['#1d2c5b', '#273a6e', '#5d77a8', '#92a9cb'], ['#121b42', '#1a2654', '#33487c', '#58719f']], cloud: ['#1a2553', '#263569', '#3a4d85', '#5b70a4'], haze: '#4a6aa0',
    ledge: ['#4a62a0', '#7690c4', '#a5bde0', '#d3e2f3', '#ffffff'], earth: ['#0f1534', '#1b2450', '#2c3a6c'], tree: 'night', dark: [152, 160, 196], glow: [104, 58, 14], shaft: '#ffc876' },
};
