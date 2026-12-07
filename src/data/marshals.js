(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const MARSHALS = {
    napoleon: {
      id: 'napoleon',
      name: 'Napoleon Bonaparte',
      title: 'Emperor of the French',
      era: '1769–1821',
      monogram: 'N',
      color: '#d4af37',
      command: 10,
      tactics: 10,
      charisma: 10,
      abilityName: "Vive l'Empereur!",
      abilityDesc: 'Instantly restores +22 Morale to all friendly regiments in a 320px radius and rallies wavering units.',
      abilityCooldown: 42,
      bio: 'Master of operational tempo, concentrated Grand Batteries, and decisive inner-line maneuvers.',
      loyalty: 100
    },
    davout: {
      id: 'davout',
      name: 'Louis-Nicolas Davout',
      title: 'The Iron Marshal',
      era: '1770–1823',
      monogram: 'LD',
      color: '#3c6e9c',
      command: 9,
      tactics: 10,
      charisma: 6,
      abilityName: 'Iron Discipline',
      abilityDesc: 'Friendly infantry gain +35% Melee Defense and halved morale shock for 16 seconds.',
      abilityCooldown: 48,
      bio: 'Never defeated in battle. Defeated double his numbers at Auerstedt through cold precision.',
      loyalty: 95
    },
    ney: {
      id: 'ney',
      name: 'Michel Ney',
      title: 'Bravest of the Brave',
      era: '1769–1815',
      monogram: 'MN',
      color: '#c93a3a',
      command: 8,
      tactics: 7,
      charisma: 9,
      abilityName: 'Headlong Assault',
      abilityDesc: 'Nearby friendly regiments surge +30% speed and +45% charge damage for 14 seconds.',
      abilityCooldown: 45,
      bio: 'Led the rear guard out of Russia musket in hand. Fearless in crisis, though fiery in judgment.',
      loyalty: 82
    },
    lannes: {
      id: 'lannes',
      name: 'Jean Lannes',
      title: 'The Roland of the Army',
      era: '1769–1809',
      monogram: 'JL',
      color: '#c9882c',
      command: 9,
      tactics: 9,
      charisma: 9,
      abilityName: 'Spearhead Shock',
      abilityDesc: 'Increases volley firepower & reload speed of nearby infantry by +25% for 15 seconds.',
      abilityCooldown: 44,
      bio: "Napoleon's closest friend and most dependable vanguard commander from Italy to Aspern-Essling.",
      loyalty: 98
    },
    murat: {
      id: 'murat',
      name: 'Joachim Murat',
      title: 'King of Cavalry',
      era: '1767–1815',
      monogram: 'JM',
      color: '#b04892',
      command: 8,
      tactics: 7,
      charisma: 9,
      abilityName: 'Thunder of the Sabers',
      abilityDesc: 'All friendly cavalry regain full stamina and deal +55% shock damage for 12 seconds.',
      abilityCooldown: 45,
      bio: 'Flamboyant in plume and gold lace. Unrivaled at leading 10,000-horse charges.',
      loyalty: 74
    },
    massena: {
      id: 'massena',
      name: 'André Masséna',
      title: 'Dear Child of Victory',
      era: '1758–1817',
      monogram: 'AM',
      color: '#467a56',
      command: 9,
      tactics: 9,
      charisma: 7,
      abilityName: 'Tenacious Hold',
      abilityDesc: 'Units near victory points heal minor fatigue and gain +30% resistance to flanking.',
      abilityCooldown: 46,
      bio: 'Relentless defensive tactician forged in the Apennines, Zurich, and Genoa.',
      loyalty: 80
    },
    desaix: {
      id: 'desaix',
      name: 'Louis Desaix',
      title: 'The Just Sultan',
      era: '1768–1800',
      monogram: 'DE',
      color: '#d4a64a',
      command: 9,
      tactics: 9,
      charisma: 9,
      abilityName: 'Turn the Tide',
      abilityDesc: 'Triggers an immediate counterattack burst: +20 Morale & +30% reload rate across friendly units.',
      abilityCooldown: 44,
      bio: 'Sacrificed his life at Marengo at dusk to turn certain defeat into Napoleon’s crowning triumph.',
      loyalty: 99
    },
    berthier: {
      id: 'berthier',
      name: 'Louis-Alexandre Berthier',
      title: 'Prince of Neuchâtel',
      era: '1753–1815',
      monogram: 'AB',
      color: '#5b6c8c',
      command: 8,
      tactics: 10,
      charisma: 7,
      abilityName: 'Grand Staff Coordination',
      abilityDesc: 'Orders execute faster and Artillery reloads 30% quicker across the field for 16 seconds.',
      abilityCooldown: 50,
      bio: 'The indispensable Chief of Staff whose tireless dispatches turned Napoleon’s flashes of genius into marches.',
      loyalty: 92
    },
    poniatowski: {
      id: 'poniatowski',
      name: 'Józef Poniatowski',
      title: 'The Polish Bayard',
      era: '1763–1813',
      monogram: 'JP',
      color: '#a82c42',
      command: 8,
      tactics: 8,
      charisma: 9,
      abilityName: 'For Polish Honor',
      abilityDesc: 'Lancers and Allied cohorts deal +40% melee attack and refuse to rout for 15 seconds.',
      abilityCooldown: 46,
      bio: 'Heroic Polish prince who fought loyally beside France until his final stand in the Elster river.',
      loyalty: 96
    }
  };

  const RIVAL_GENERALS = {
    wellington: {
      id: 'wellington',
      name: 'Arthur Wellesley, Duke of Wellington',
      faction: 'britain',
      title: 'The Iron Duke',
      abilityName: 'Reverse-Slope Discipline',
      desc: 'Steady defensive tactician who preserves reserves behind ridges until the decisive counter-stroke.'
    },
    blucher: {
      id: 'blucher',
      name: 'Gebhard Leberecht von Blücher',
      faction: 'prussia',
      title: 'Marschall Vorwärts',
      abilityName: 'Vorwärts!',
      desc: 'Never stays beaten; drives Prussian columns tirelessly forward regardless of losses.'
    },
    kutuzov: {
      id: 'kutuzov',
      name: 'Mikhail Kutuzov',
      faction: 'russia',
      title: 'Field Marshal of Russia',
      abilityName: 'Winter & Depth',
      desc: 'Patient master of attrition who trades space for time and exhausts invaders.'
    },
    archduke_charles: {
      id: 'archduke_charles',
      name: 'Archduke Charles of Austria',
      faction: 'austria',
      title: 'Victor of Aspern',
      abilityName: 'Massed Austrian Battery',
      desc: 'Reformed Habsburg commander capable of matching French corps maneuvers.'
    },
    murad_bey: {
      id: 'murad_bey',
      name: 'Murad Bey',
      faction: 'ottoman',
      title: 'Bey of Cairo',
      abilityName: 'Nile Tempest',
      desc: 'Fearless Mameluke warrior-aristocrat leading golden cavalry charges.'
    },
    mulgrave: {
      id: 'mulgrave',
      name: 'General O’Hara & Coalition Garrison',
      faction: 'britain',
      title: 'Defenders of Toulon',
      abilityName: 'Naval Crossfire',
      desc: 'Anglo-Spanish garrison holding Fort Mulgrave above the harbor of Toulon.'
    },
    beaulieu: {
      id: 'beaulieu',
      name: 'Johann Peter Beaulieu / Alvinczi',
      faction: 'austria',
      title: 'Imperial Field Marshal',
      abilityName: 'Bridge Defense',
      desc: 'Veteran Habsburg general defending river crossings across Northern Italy.'
    },
    melas: {
      id: 'melas',
      name: 'Michael von Melas',
      faction: 'austria',
      title: 'Commander in Piedmont',
      abilityName: 'Piemonte Countermarch',
      desc: 'Austrian commander who nearly broke Bonaparte at Marengo before Desaix arrived.'
    }
  };

  NG.MARSHALS = MARSHALS;
  NG.RIVAL_GENERALS = RIVAL_GENERALS;
})(window);
