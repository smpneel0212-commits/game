(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const BATTLE_MAPS = {
    toulon_1793: {
      id: 'toulon_1793',
      name: 'Siege of Toulon — Fort Mulgrave',
      region: 'Southern France Coast',
      date: 'December 17, 1793',
      theme: 'coastal',
      weather: 'rain',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 110, y: 180, w: 340, h: 740 },
      enemySpawnRect: { x: 1160, y: 180, w: 460, h: 740 },
      hills: [
        { x: 1340, y: 540, rx: 300, ry: 340, angle: 0, level: 2 },
        { x: 420, y: 660, rx: 220, ry: 200, angle: 0.2, level: 1 }
      ],
      rivers: [
        {
          points: [[1640, 0], [1600, 320], [1670, 720], [1620, 1100]],
          width: 240,
          isSea: true,
          bridges: [],
          fords: []
        }
      ],
      forests: [
        { x: 640, y: 210, rx: 145, ry: 110 },
        { x: 760, y: 880, rx: 165, ry: 120 }
      ],
      structures: [
        { name: 'Fort Mulgrave (Little Gibraltar)', x: 1310, y: 510, w: 120, h: 110, type: 'redoubt', defenseBonus: 0.35 },
        { name: 'Batterie des Sans-Culottes', x: 520, y: 610, w: 74, h: 64, type: 'redoubt', defenseBonus: 0.2 }
      ],
      walls: [
        { x1: 1140, y1: 310, x2: 1180, y2: 490 },
        { x1: 1170, y1: 630, x2: 1130, y2: 810 }
      ],
      objectives: [
        { id: 'fort_mulgrave', name: 'Fort Mulgrave Heights', x: 1350, y: 545, radius: 115, points: 2 }
      ]
    },

    lodi_1796: {
      id: 'lodi_1796',
      name: 'Bridge of Lodi — Adda River',
      region: 'Lombardy, Northern Italy',
      date: 'May 10, 1796',
      theme: 'italian',
      weather: 'clear',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 120, y: 180, w: 460, h: 740 },
      enemySpawnRect: { x: 1080, y: 180, w: 520, h: 740 },
      hills: [
        { x: 1420, y: 550, rx: 240, ry: 310, angle: 0, level: 1 },
        { x: 430, y: 360, rx: 190, ry: 170, angle: -0.2, level: 1 }
      ],
      rivers: [
        {
          points: [[880, 0], [920, 290], [875, 560], [915, 830], [885, 1100]],
          width: 72,
          bridges: [
            { x: 895, y: 555, w: 135, h: 52, angle: 0 }
          ],
          fords: [
            { x: 905, y: 195, r: 58 },
            { x: 900, y: 900, r: 58 }
          ]
        }
      ],
      forests: [
        { x: 640, y: 190, rx: 130, ry: 95 },
        { x: 1190, y: 890, rx: 150, ry: 110 }
      ],
      structures: [
        { name: 'Lodi Town Gate', x: 740, y: 515, w: 85, h: 75, type: 'village', defenseBonus: 0.22 },
        { name: 'Austrian Battery Redoubt', x: 1180, y: 520, w: 90, h: 85, type: 'redoubt', defenseBonus: 0.25 }
      ],
      walls: [
        { x1: 720, y1: 350, x2: 750, y2: 480 },
        { x1: 750, y1: 625, x2: 720, y2: 780 }
      ],
      objectives: [
        { id: 'adda_bridge', name: 'The Lodi Bridge', x: 905, y: 555, radius: 95, points: 1 },
        { id: 'east_bank_guns', name: 'East Bank Redoubt', x: 1210, y: 555, radius: 105, points: 2 }
      ]
    },

    pyramids_1798: {
      id: 'pyramids_1798',
      name: 'Embabeh & The Pyramids of Giza',
      region: 'Lower Egypt, Nile Valley',
      date: 'July 21, 1798',
      theme: 'desert',
      weather: 'heat',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 140, y: 200, w: 420, h: 700 },
      enemySpawnRect: { x: 1120, y: 160, w: 500, h: 780 },
      hills: [
        { x: 620, y: 240, rx: 210, ry: 150, angle: 0.2, level: 1 },
        { x: 1220, y: 840, rx: 220, ry: 160, angle: -0.25, level: 1 }
      ],
      rivers: [
        {
          points: [[1610, 0], [1565, 360], [1630, 740], [1590, 1100]],
          width: 140,
          bridges: [],
          fords: []
        }
      ],
      forests: [
        { x: 960, y: 220, rx: 115, ry: 85 },
        { x: 890, y: 880, rx: 125, ry: 90 }
      ],
      structures: [
        { name: 'Great Pyramid Silhouette', x: 260, y: 920, w: 125, h: 125, type: 'pyramid', defenseBonus: 0.1 },
        { name: 'Fortified Village of Embabeh', x: 1290, y: 470, w: 115, h: 115, type: 'village', defenseBonus: 0.28 }
      ],
      walls: [
        { x1: 1210, y1: 390, x2: 1245, y2: 615 }
      ],
      objectives: [
        { id: 'desert_center', name: 'Caravan Crossroads', x: 900, y: 550, radius: 110, points: 1 },
        { id: 'embabeh_fort', name: 'Embabeh Entrenchments', x: 1320, y: 520, radius: 115, points: 2 }
      ]
    },

    marengo_1800: {
      id: 'marengo_1800',
      name: 'Plain of Marengo — Fontanone Stream',
      region: 'Piedmont, Northern Italy',
      date: 'June 14, 1800',
      theme: 'italian',
      weather: 'clear',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 160, y: 180, w: 420, h: 740 },
      enemySpawnRect: { x: 1080, y: 160, w: 520, h: 780 },
      hills: [
        { x: 520, y: 540, rx: 220, ry: 220, angle: 0, level: 1 },
        { x: 1260, y: 380, rx: 250, ry: 210, angle: 0.15, level: 1 }
      ],
      rivers: [
        {
          points: [[820, 0], [855, 290], [810, 560], [860, 860], [830, 1100]],
          width: 44,
          bridges: [
            { x: 830, y: 550, w: 110, h: 48, angle: 0 }
          ],
          fords: [
            { x: 845, y: 270, r: 65 },
            { x: 845, y: 840, r: 65 }
          ]
        }
      ],
      forests: [
        { x: 580, y: 220, rx: 140, ry: 105 },
        { x: 1120, y: 830, rx: 155, ry: 120 }
      ],
      structures: [
        { name: 'Marengo Farmhouse', x: 690, y: 520, w: 92, h: 80, type: 'chateau', defenseBonus: 0.28 },
        { name: 'San Giuliano Ridge', x: 1170, y: 540, w: 85, h: 80, type: 'village', defenseBonus: 0.22 }
      ],
      walls: [
        { x1: 650, y1: 420, x2: 675, y2: 640 }
      ],
      objectives: [
        { id: 'marengo_farm', name: 'Marengo Crossroads', x: 730, y: 555, radius: 105, points: 1 },
        { id: 'san_giuliano', name: 'San Giuliano Heights', x: 1210, y: 555, radius: 110, points: 2 }
      ]
    },

    austerlitz_1805: {
      id: 'austerlitz_1805',
      name: 'Pratzen Heights — Battle of Austerlitz',
      region: 'Moravia, Austrian Empire',
      date: 'December 2, 1805',
      theme: 'winter',
      weather: 'fog',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 130, y: 170, w: 420, h: 760 },
      enemySpawnRect: { x: 1040, y: 160, w: 560, h: 780 },
      hills: [
        { x: 960, y: 520, rx: 285, ry: 270, angle: -0.1, level: 2 },
        { x: 430, y: 270, rx: 200, ry: 145, angle: 0.1, level: 1 },
        { x: 1360, y: 260, rx: 220, ry: 165, angle: 0, level: 1 }
      ],
      rivers: [
        {
          points: [[610, 0], [645, 310], [615, 620], [660, 1100]],
          width: 42,
          bridges: [
            { x: 625, y: 455, w: 100, h: 44, angle: 0 },
            { x: 640, y: 845, w: 100, h: 44, angle: 0 }
          ],
          fords: [
            { x: 635, y: 220, r: 58 },
            { x: 625, y: 650, r: 58 }
          ]
        }
      ],
      forests: [
        { x: 410, y: 860, rx: 145, ry: 100 },
        { x: 1370, y: 850, rx: 155, ry: 115 }
      ],
      structures: [
        { name: 'Santon Hill Chapel', x: 430, y: 250, w: 80, h: 70, type: 'redoubt', defenseBonus: 0.28 },
        { name: 'Pratzen Village & Plateau', x: 940, y: 500, w: 96, h: 86, type: 'village', defenseBonus: 0.22 },
        { name: 'Telnitz Granary', x: 585, y: 880, w: 86, h: 74, type: 'chateau', defenseBonus: 0.28 }
      ],
      walls: [
        { x1: 880, y1: 410, x2: 910, y2: 630 }
      ],
      objectives: [
        { id: 'pratzen_heights', name: 'Pratzen Heights', x: 960, y: 525, radius: 130, points: 2 },
        { id: 'telnitz_flank', name: 'Telnitz & Satschan Ponds', x: 620, y: 890, radius: 95, points: 1 }
      ]
    },

    friedland_1807: {
      id: 'friedland_1807',
      name: 'Jena–Friedland Campaign — Alle River Bend',
      region: 'East Prussia',
      date: 'June 14, 1807',
      theme: 'autumn',
      weather: 'clear',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 130, y: 180, w: 430, h: 740 },
      enemySpawnRect: { x: 1050, y: 180, w: 480, h: 740 },
      hills: [
        { x: 560, y: 480, rx: 220, ry: 220, angle: 0, level: 1 },
        { x: 1120, y: 310, rx: 200, ry: 165, angle: 0.2, level: 1 }
      ],
      rivers: [
        {
          points: [[1540, 0], [1480, 320], [1565, 580], [1495, 860], [1550, 1100]],
          width: 78,
          bridges: [
            { x: 1545, y: 565, w: 130, h: 52, angle: 0 }
          ],
          fords: []
        }
      ],
      forests: [
        { x: 740, y: 200, rx: 165, ry: 120 },
        { x: 760, y: 900, rx: 170, ry: 115 }
      ],
      structures: [
        { name: 'Posthenen Mill', x: 660, y: 525, w: 86, h: 76, type: 'chateau', defenseBonus: 0.25 },
        { name: 'Friedland Town', x: 1410, y: 515, w: 105, h: 98, type: 'village', defenseBonus: 0.25 }
      ],
      walls: [
        { x1: 1030, y1: 420, x2: 1055, y2: 670 }
      ],
      objectives: [
        { id: 'posthenen', name: 'Posthenen Ridge', x: 690, y: 545, radius: 105, points: 1 },
        { id: 'friedland_bridges', name: 'Friedland Bridges', x: 1440, y: 560, radius: 115, points: 2 }
      ]
    },

    wagram_1809: {
      id: 'wagram_1809',
      name: 'Marchfeld Plain — Wagram',
      region: 'Lower Austria, Danube Valley',
      date: 'July 6, 1809',
      theme: 'autumn',
      weather: 'clear',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 140, y: 170, w: 430, h: 760 },
      enemySpawnRect: { x: 1110, y: 160, w: 520, h: 780 },
      hills: [
        { x: 1290, y: 530, rx: 280, ry: 380, angle: 0, level: 2 },
        { x: 680, y: 560, rx: 190, ry: 180, angle: 0, level: 1 }
      ],
      rivers: [
        {
          points: [[960, 0], [985, 340], [950, 680], [985, 1100]],
          width: 48,
          bridges: [
            { x: 965, y: 310, w: 105, h: 46, angle: 0 },
            { x: 965, y: 560, w: 105, h: 46, angle: 0 },
            { x: 970, y: 830, w: 105, h: 46, angle: 0 }
          ],
          fords: [
            { x: 960, y: 440, r: 58 },
            { x: 960, y: 710, r: 58 }
          ]
        }
      ],
      forests: [
        { x: 460, y: 200, rx: 145, ry: 100 },
        { x: 490, y: 900, rx: 155, ry: 105 }
      ],
      structures: [
        { name: 'Aderklaa Village', x: 790, y: 380, w: 92, h: 82, type: 'village', defenseBonus: 0.25 },
        { name: 'Wagram Plateau', x: 1290, y: 510, w: 108, h: 94, type: 'redoubt', defenseBonus: 0.30 }
      ],
      walls: [
        { x1: 1120, y1: 300, x2: 1150, y2: 790 }
      ],
      objectives: [
        { id: 'aderklaa', name: 'Aderklaa Crossroads', x: 825, y: 415, radius: 100, points: 1 },
        { id: 'wagram_heights', name: 'Russbach Escarpment', x: 1320, y: 545, radius: 125, points: 2 }
      ]
    },

    borodino_1812: {
      id: 'borodino_1812',
      name: 'Borodino — The Great Raevsky Redoubt',
      region: 'Western Muscovy, Russian Empire',
      date: 'September 7, 1812',
      theme: 'winter',
      weather: 'snow',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 140, y: 170, w: 430, h: 760 },
      enemySpawnRect: { x: 1060, y: 160, w: 540, h: 780 },
      hills: [
        { x: 1140, y: 450, rx: 260, ry: 220, angle: 0, level: 2 },
        { x: 1080, y: 810, rx: 210, ry: 170, angle: -0.2, level: 1 },
        { x: 520, y: 550, rx: 220, ry: 220, angle: 0, level: 1 }
      ],
      rivers: [
        {
          points: [[820, 0], [845, 360], [810, 720], [840, 1100]],
          width: 44,
          bridges: [
            { x: 830, y: 435, w: 105, h: 46, angle: 0 },
            { x: 825, y: 780, w: 105, h: 46, angle: 0 }
          ],
          fords: [
            { x: 825, y: 600, r: 62 }
          ]
        }
      ],
      forests: [
        { x: 640, y: 185, rx: 165, ry: 115 },
        { x: 1380, y: 900, rx: 170, ry: 125 }
      ],
      structures: [
        { name: 'Raevsky Great Redoubt', x: 1110, y: 400, w: 115, h: 105, type: 'redoubt', defenseBonus: 0.36 },
        { name: 'Bagration Flèches', x: 1040, y: 765, w: 96, h: 86, type: 'redoubt', defenseBonus: 0.30 }
      ],
      walls: [
        { x1: 1010, y1: 360, x2: 1045, y2: 530 },
        { x1: 960, y1: 710, x2: 990, y2: 880 }
      ],
      objectives: [
        { id: 'raevsky_redoubt', name: 'Raevsky Redoubt', x: 1155, y: 445, radius: 120, points: 2 },
        { id: 'bagration_fleches', name: 'Bagration Flèches', x: 1080, y: 800, radius: 105, points: 1 }
      ]
    },

    leipzig_1813: {
      id: 'leipzig_1813',
      name: 'Leipzig — Battle of the Nations',
      region: 'Saxony, Confederation of the Rhine',
      date: 'October 18, 1813',
      theme: 'autumn',
      weather: 'rain',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 430, y: 220, w: 380, h: 660 },
      enemySpawnRect: { x: 1080, y: 150, w: 540, h: 800 },
      hills: [
        { x: 820, y: 550, rx: 240, ry: 260, angle: 0, level: 1 },
        { x: 1340, y: 310, rx: 210, ry: 170, angle: 0, level: 1 }
      ],
      rivers: [
        {
          points: [[240, 0], [265, 360], [225, 720], [260, 1100]],
          width: 68,
          bridges: [
            { x: 248, y: 545, w: 120, h: 52, angle: 0 }
          ],
          fords: []
        }
      ],
      forests: [
        { x: 960, y: 195, rx: 145, ry: 100 },
        { x: 980, y: 905, rx: 155, ry: 105 }
      ],
      structures: [
        { name: 'Probstheida Fortress Village', x: 840, y: 505, w: 110, h: 100, type: 'village', defenseBonus: 0.30 },
        { name: 'Tobacco Mill Redoubt', x: 590, y: 525, w: 86, h: 78, type: 'redoubt', defenseBonus: 0.25 }
      ],
      walls: [
        { x1: 930, y1: 420, x2: 960, y2: 670 }
      ],
      objectives: [
        { id: 'probstheida', name: 'Probstheida Strongpoint', x: 890, y: 550, radius: 120, points: 2 },
        { id: 'elster_bridge', name: 'Elster Crossing', x: 260, y: 545, radius: 95, points: 1 }
      ]
    },

    waterloo_1815: {
      id: 'waterloo_1815',
      name: 'Mont-Saint-Jean — Waterloo',
      region: 'Brabant, Southern Netherlands',
      date: 'June 18, 1815',
      theme: 'mud',
      weather: 'rain',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 150, y: 180, w: 420, h: 740 },
      enemySpawnRect: { x: 1120, y: 160, w: 500, h: 780 },
      hills: [
        { x: 1240, y: 550, rx: 280, ry: 420, angle: 0, level: 2 },
        { x: 430, y: 550, rx: 230, ry: 340, angle: 0, level: 1 }
      ],
      rivers: [],
      forests: [
        { x: 760, y: 880, rx: 165, ry: 125 },
        { x: 1520, y: 175, rx: 175, ry: 125 }
      ],
      structures: [
        { name: 'Château d’Hougoumont', x: 740, y: 785, w: 110, h: 98, type: 'chateau', defenseBonus: 0.38 },
        { name: 'La Haye Sainte Farm', x: 935, y: 510, w: 96, h: 86, type: 'chateau', defenseBonus: 0.34 },
        { name: 'Papelotte Farmstead', x: 965, y: 205, w: 88, h: 76, type: 'village', defenseBonus: 0.25 }
      ],
      walls: [
        { x1: 1095, y1: 210, x2: 1110, y2: 880 }
      ],
      objectives: [
        { id: 'la_haye_sainte', name: 'La Haye Sainte', x: 980, y: 545, radius: 105, points: 1 },
        { id: 'hougoumont', name: 'Hougoumont Stronghold', x: 790, y: 830, radius: 105, points: 1 },
        { id: 'mont_saint_jean', name: 'Mont-Saint-Jean Ridge', x: 1265, y: 545, radius: 125, points: 2 }
      ]
    },

    chateau_dif_1815: {
      id: 'chateau_dif_1815',
      name: "Château d'If — Mediterranean Bastion",
      region: 'Bay of Marseille',
      date: 'February 1815',
      theme: 'coastal',
      weather: 'rain',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 260, y: 240, w: 320, h: 620 },
      enemySpawnRect: { x: 1140, y: 240, w: 380, h: 620 },
      hills: [
        { x: 920, y: 550, rx: 460, ry: 370, angle: 0, level: 2 }
      ],
      rivers: [
        { points: [[95, 0], [85, 550], [95, 1100]], width: 170, isSea: true, bridges: [], fords: [] },
        { points: [[1705, 0], [1715, 550], [1705, 1100]], width: 170, isSea: true, bridges: [], fords: [] }
      ],
      forests: [
        { x: 520, y: 260, rx: 110, ry: 85 },
        { x: 1280, y: 840, rx: 120, ry: 90 }
      ],
      structures: [
        { name: "Château d'If Citadel", x: 860, y: 480, w: 130, h: 130, type: 'redoubt', defenseBonus: 0.32 }
      ],
      walls: [
        { x1: 720, y1: 350, x2: 720, y2: 750 },
        { x1: 1100, y1: 350, x2: 1100, y2: 750 }
      ],
      objectives: [
        { id: 'chateau_keep', name: "Château d'If Lighthouse", x: 920, y: 545, radius: 120, points: 2 }
      ]
    },

    montecristo_duel: {
      id: 'montecristo_duel',
      name: 'Monte Cristo Cliffs — Dawn Arena',
      region: 'Isle of Montecristo & Elba Coast',
      date: '1815 / 1838',
      theme: 'italian',
      weather: 'clear',
      width: 1800,
      height: 1100,
      playerSpawnRect: { x: 420, y: 340, w: 220, h: 420 },
      enemySpawnRect: { x: 1160, y: 340, w: 220, h: 420 },
      hills: [
        { x: 900, y: 550, rx: 360, ry: 290, angle: 0, level: 1 }
      ],
      rivers: [
        { points: [[1670, 0], [1650, 550], [1670, 1100]], width: 220, isSea: true, bridges: [], fords: [] }
      ],
      forests: [
        { x: 640, y: 210, rx: 145, ry: 95 },
        { x: 1120, y: 880, rx: 155, ry: 105 }
      ],
      structures: [
        { name: 'Monte Cristo Cliff Manor', x: 850, y: 220, w: 105, h: 90, type: 'chateau', defenseBonus: 0.2 }
      ],
      walls: [
        { x1: 880, y1: 410, x2: 920, y2: 690 }
      ],
      objectives: [
        { id: 'duel_ring', name: 'Cliffside Duel Ground', x: 900, y: 550, radius: 135, points: 2 }
      ]
    }
  };

  NG.BATTLE_MAPS = BATTLE_MAPS;
})(window);
