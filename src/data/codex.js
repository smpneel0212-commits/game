(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const CODEX_ENTRIES = [
    {
      id: 'corsica_brienne',
      category: 'Biography',
      title: 'From Ajaccio to Brienne (1769–1785)',
      era: 'Youth & Training',
      unlockedByDefault: true,
      body: 'Born Napoleone di Buonaparte in Ajaccio, Corsica, just months after France annexed the island from Genoa. Mocked at the royal military school of Brienne-le-Château for his thick Corsican accent and fierce pride, the boy withdrew into mathematics, artillery ballistics, and histories of Caesar and Alexander.'
    },
    {
      id: 'siege_toulon',
      category: 'Campaigns',
      title: 'The Siege of Toulon (1793)',
      era: 'Revolutionary Wars',
      body: 'As a 24-year-old artillery captain, Napoleon recognized a single crucial insight: capture Fort Mulgrave ("Little Gibraltar") overlooking Toulon’s anchorage, and the British Royal Navy would be forced to abandon the port. Despite a bayonet wound in the thigh, he dragged batteries into range through winter mud and broke the siege.'
    },
    {
      id: 'gribeauval',
      category: 'Doctrine & Arms',
      title: 'The Gribeauval Artillery System',
      era: 'Tactical Science',
      unlockedByDefault: true,
      body: 'Standardized cannon calibers (4-, 8-, and 12-pounders), interchangeable parts, and lightened carriages gave French gunners unmatched mobility. Roundshot bounded down enemy columns like lethal iron bowling balls; at under 300 paces, crews switched to tin canisters packed with hundreds of musket balls.'
    },
    {
      id: 'charleville_musket',
      category: 'Doctrine & Arms',
      title: 'Charleville 1777 Musket & Bayonet',
      era: 'Tactical Science',
      unlockedByDefault: true,
      body: 'A smoothbore .69-caliber flintlock accurate to barely 80–100 yards individually, yet devastating when fired in massed three-rank volleys. Rain could damp the priming pan, slowing rates of fire, making the cold socket bayonet decisive.'
    },
    {
      id: 'square_vs_cavalry',
      category: 'Tactics',
      title: 'Hollow Square vs. Heavy Cavalry',
      era: 'Tactical Science',
      unlockedByDefault: true,
      body: 'Horses will not impale themselves upon an unbroken wall of bayonets. When horsemen approached, infantry rapidly formed a four-sided Hollow Square. Yet a square was dense and motionless—an inviting target for enemy artillery.'
    },
    {
      id: 'army_of_italy',
      category: 'Campaigns',
      title: 'The Italian Whirlwind (1796–1797)',
      era: 'Rise of the General',
      body: 'Given command of a ragged, unpaid army of 37,000 men, Napoleon promised them glory and the fertile plains of Lombardy. Using "central position" maneuvers, he split Piedmontese and Austrian armies, crossed the Adda under fire at Lodi, and won six battles in twelve months.'
    },
    {
      id: 'egypt_rosetta',
      category: 'Biography',
      title: 'Savants, Squares & The Nile (1798)',
      era: 'Egyptian Expedition',
      body: 'Napoleon sailed for Egypt with 167 scholars alongside 38,000 soldiers. At the Battle of the Pyramids, huge divisional squares of French infantry shattered Murad Bey’s medieval Mameluke charges. Though Nelson wrecked the French fleet at Aboukir Bay, the expedition uncovered the Rosetta Stone.'
    },
    {
      id: 'eighteen_brumaire',
      category: 'Statecraft',
      title: 'Coup of 18 Brumaire & First Consul',
      era: 'Consulate',
      body: 'Returning from Egypt in 1799 to a crumbling Directory, Napoleon and his brother Lucien dispersed the legislative council at Saint-Cloud, establishing the Consulate—with Napoleon as First Consul, absolute master of France at age thirty.'
    },
    {
      id: 'austerlitz_sun',
      category: 'Campaigns',
      title: 'The Sun of Austerlitz (December 2, 1805)',
      era: 'Imperial Zenith',
      body: 'Fought on the anniversary of his coronation, Austerlitz remains one of history’s supreme tactical masterpieces. Napoleon deliberately weakened his right flank to lure the Allies off the Pratzen Heights, then punched through the winter fog to cut the Coalition army in two.'
    },
    {
      id: 'code_napoleon_codex',
      category: 'Statecraft',
      title: 'Le Code Civil (Code Napoléon)',
      era: 'Imperial Legacy',
      body: '"My true glory is not to have won forty battles," Napoleon dictated on St. Helena. "What nothing will destroy, what will live forever, is my Civil Code." It enshrined equality before the law, secular civil courts, and property rights across Europe.'
    },
    {
      id: 'borodino_1812',
      category: 'Campaigns',
      title: 'The Abyss of 1812: Borodino & Berezina',
      era: 'Twilight of Empire',
      body: 'Crossing the Niemen with over 600,000 men of twenty nations, Napoleon sought a decisive battle Kutuzov refused to offer until Borodino—a brutal frontal slaughter costing 70,000 casualties in a single day. Entering an empty, burning Moscow spelled doom under the oncoming Russian winter.'
    },
    {
      id: 'waterloo_st_helena',
      category: 'Biography',
      title: 'Waterloo & The Rock of St. Helena (1815–1821)',
      era: 'Epilogue',
      body: 'Escaping Elba with a thousand guardsmen, Napoleon reclaimed France without firing a shot—only to meet Wellington’s steady redcoats on the ridge of Mont-Saint-Jean and Blücher’s relentless Prussians on his flank. Exiled to remote St. Helena in the South Atlantic, he died in May 1821, leaving Europe forever remade.'
    }
  ];

  NG.CODEX_ENTRIES = CODEX_ENTRIES;
})(window);
