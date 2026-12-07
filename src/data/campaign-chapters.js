(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const CAMPAIGN_CHAPTERS = [
    {
      id: 1,
      code: 'I',
      year: '1769–1793',
      title: 'The Hungry Lieutenant',
      subtitle: 'Corsica, Brienne & The Siege of Toulon',
      location: 'Ajaccio & Toulon, Southern France',
      mapCoords: { x: 430, y: 495 },
      mapId: 'toulon_1793',
      enemyFaction: 'britain',
      rivalGeneral: 'mulgrave',
      startingReinforcements: ['fr_fusiliers', 'fr_artillery_12'],
      unlockMarshal: 'berthier',
      unlockCodex: 'siege_toulon',
      quote: '"He who fears being conquered is sure of defeat."',
      rewardGold: 550,
      narrativeBeats: [
        {
          speaker: 'Chronicle — Ajaccio to Brienne',
          mood: 'reflective',
          text: '1769–1785. Born on wild Corsica months after French conquest, young Napoleone di Buonaparte grows up mocked at Brienne’s royal military academy for his rough island accent and patched coat. While aristocratic cadets brag of lineage, you bury yourself in geometry, Plutarch’s Lives, and the trajectories of cannonballs.',
          choices: [
            {
              label: 'Master ballistic mathematics & artillery science in solitude',
              hint: '+1 Artillery Damage bonus permanently & +5 Imperial Authority',
              effects: { authority: 5, trait: 'Artillery Prodigy', artilleryBonus: 0.08 }
            },
            {
              label: 'Lead snowball sieges & command loyal cadets in mock wars',
              hint: '+5 Army Morale & +150 Francs patronage',
              effects: { authority: 3, morale: 5, gold: 150, trait: 'Born Commander' }
            }
          ]
        },
        {
          speaker: 'Toulon War Council — December 1793',
          mood: 'urgent',
          text: 'The Revolution burns. Royalists have surrendered Toulon and its Mediterranean Fleet to Britain’s Royal Navy. Older generals bungle frontal attacks, until an obscure 24-year-old captain steps forward and points to a jagged promontory: Fort Mulgrave—"Little Gibraltar." Capture that hill, and Admiral Hood’s warships must flee or burn.',
          choices: [
            {
              label: 'Drag 24-pounders through mud by night into "Battery of the Fearless"',
              hint: 'Start Battle with extra Artillery ammunition & +5 Berthier Loyalty',
              effects: { authority: 6, extraAmmo: 6, marshalLoyalty: { berthier: 5 } }
            },
            {
              label: 'Demand immediate night infantry assault ahead of the bombardment',
              hint: 'Extra Fusiliers join your vanguard, -4 Army Morale from exhaustion',
              effects: { authority: 4, morale: -4, freeUnit: 'fr_fusiliers' }
            }
          ]
        }
      ],
      battleBriefing: 'Storm Fort Mulgrave through driving winter rain! Use your Gribeauval battery to silence the British forward walls, then push infantry columns uphill to seize the redoubt before Allied reserves counterattack.',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Capt. Bonaparte (Artillery Staff)', marshalId: 'napoleon' },
        { type: 'fr_fusiliers', name: '1st Volunteers of Toulon' },
        { type: 'fr_fusiliers', name: '2nd Line Battalion' },
        { type: 'fr_voltigeurs', name: 'Corsican Chasseurs' },
        { type: 'fr_artillery_12', name: 'Battery of the Fearless' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Gen. O’Hara’s Garrison Staff' },
        { type: 'gb_redcoats', name: 'Royal Scots Garrison' },
        { type: 'gb_redcoats', name: '11th Regiment of Foot' },
        { type: 'gb_95th_rifles', name: 'Naval Sharpshooters' },
        { type: 'coalition_artillery', name: 'Fort Mulgrave Rampart Guns' }
      ],
      victoryText: 'Despite a British bayonet thrust into your thigh, the tricolor rises over Little Gibraltar! Admiral Hood’s fleet sails into the night in flames. At 24, you are promoted straight to Brigadier General.',
      defeatText: 'Repulsed beneath Fort Mulgrave’s crossfire, the Revolutionary Committee threatens your arrest—yet your surviving batteries hold the perimeter for another desperate assault.'
    },

    {
      id: 2,
      code: 'II',
      year: '1796–1797',
      title: 'The Whirlwind of Italy',
      subtitle: 'Lodi, Arcole & The Little Corporal',
      location: 'Lombardy, Northern Italy',
      mapCoords: { x: 495, y: 475 },
      mapId: 'lodi_1796',
      enemyFaction: 'austria',
      rivalGeneral: 'beaulieu',
      unlockMarshal: 'lannes',
      unlockCodex: 'army_of_italy',
      quote: '"Soldiers! You are naked, ill-fed! I will lead you into the most fertile plains in the world!"',
      rewardGold: 700,
      narrativeBeats: [
        {
          speaker: 'Nice Headquarters — March 1796',
          mood: 'inspiring',
          text: 'Freshly wed to the enchanting Joséphine de Beauharnais—yet parted after forty-eight hours—you take command of 37,000 barefoot, unpaid men of the Army of Italy. Veteran generals sneer at the pale, gaunt 26-year-old "political general." Outside the tent, the troops demand boots and bread.',
          choices: [
            {
              label: 'Deliver an electrifying proclamation promising glory, honor, and Lombardy’s riches',
              hint: '+10 Army Morale & +8 Imperial Authority',
              effects: { authority: 8, morale: 10, gold: 100 }
            },
            {
              label: 'Execute corrupt supply contractors & distribute hidden silver directly to regiments',
              hint: '+350 Francs & +5 Marshal Loyalty',
              effects: { gold: 350, authority: 5, marshalLoyalty: { berthier: 5 } }
            }
          ]
        },
        {
          speaker: 'Colonel Jean Lannes — Approach to Lodi',
          mood: 'action',
          text: 'Austrian Field Marshal Beaulieu has pulled behind the Adda River, leaving a wooden bridge 170 meters long swept by fourteen Austrian cannons. Lannes eyes the narrow causeway: "Say the word, General, and my grenadiers will run the gauntlet through grapeshot!"',
          choices: [
            {
              label: 'Send Cavalry upstream to ford the river while Lannes storms the bridge!',
              hint: 'Start with extra Hussars & +10 Lannes Loyalty',
              effects: { freeUnit: 'fr_hussars', marshalLoyalty: { lannes: 10 }, authority: 5 }
            },
            {
              label: 'Aim every French cannon directly down the bridge to shatter their battery first',
              hint: 'Start with bonus Artillery Battery & lower enemy morale',
              effects: { freeUnit: 'fr_artillery_12', authority: 4 }
            }
          ]
        }
      ],
      battleBriefing: 'Cross the Adda River at Lodi! Beware Austrian canister fire down the bridge chokepoint—you can flank through the northern and southern river fords with Hussars and Voltigeurs while storming the East Bank Redoubt.',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Gen. Bonaparte', marshalId: 'napoleon' },
        { type: 'fr_fusiliers', name: '32nd Demi-Brigade' },
        { type: 'fr_fusiliers', name: 'Lannes’ Grenadier Vanguard', marshalId: 'lannes' },
        { type: 'fr_voltigeurs', name: 'Tirailleurs du Pô' },
        { type: 'fr_hussars', name: '1st Hussars' },
        { type: 'fr_artillery_12', name: 'Army of Italy Battery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Gen. Sebottendorf Staff' },
        { type: 'au_whitecoats', name: 'Austrian Bridge Guard' },
        { type: 'au_whitecoats', name: 'Bohemian Fusiliers' },
        { type: 'au_hungarian_grenadiers', name: 'Hungarian Reserve' },
        { type: 'coalition_artillery', name: 'Adda Bank 12-Pounder Battery' }
      ],
      victoryText: 'Side by side with Lannes and Berthier, you sprint onto the bridge through whistling canister! The men dub you "Le Petit Caporal." That evening, you write to Paris not as a servant of the Directory—but as a star rising over Europe.',
      defeatText: 'The bridge turns into an abattoir under Habsburg fire. You pull back to reorganize along the Po before attempting another crossing.'
    },

    {
      id: 3,
      code: 'III',
      year: '1798–1799',
      title: 'Shadows of the Nile',
      subtitle: 'Expedition to Egypt & Battle of the Pyramids',
      location: 'Embabeh, Near Cairo, Egypt',
      mapCoords: { x: 840, y: 760 },
      mapId: 'pyramids_1798',
      enemyFaction: 'ottoman',
      rivalGeneral: 'murad_bey',
      unlockMarshal: 'desaix',
      unlockCodex: 'egypt_rosetta',
      quote: '"Soldiers! From the summits of these monuments, forty centuries look down upon you!"',
      rewardGold: 850,
      narrativeBeats: [
        {
          speaker: 'Alexandria Desert March — July 1798',
          mood: 'austere',
          text: 'To sever Britain’s lifeline to India, you slip past Nelson’s fleet and land in Egypt with 38,000 soldiers—and 167 scholars, astronomers, and artists. Heat scorches the dunes. Thirst drives men mad. Out on the horizon, glittering silhouettes appear: 6,000 armored Mameluke horsemen under Murad Bey.',
          choices: [
            {
              label: 'Protect the savants & water trains inside huge infantry Squares',
              hint: '+6 Authority, unlocks Scholarly Discovery & +8 Desaix Loyalty',
              effects: { authority: 6, morale: 4, marshalLoyalty: { desaix: 8 }, gold: 150 }
            },
            {
              label: 'Drive forced night marches straight at Cairo before Murad gathers more horsemen',
              hint: '+10 Cavalry speed boost in Egypt, -5 Army Morale from heat',
              effects: { morale: -5, authority: 5, freeUnit: 'fr_hussars' }
            }
          ]
        },
        {
          speaker: 'General Louis Desaix — Before the Pyramids',
          mood: 'tense',
          text: 'On the shimmering plain of Embabeh, the Mamelukes raise Damascus blades atop Arabian stallions. Desaix turns to you: "No line of muskets can survive their shock alone. Every division must close into Hollow Squares, cannon at the corners, savants and baggage in the center!"',
          choices: [
            {
              label: '"Savants and donkeys in the middle! Infantry—FORM SQUARE on sight!"',
              hint: '+10% anti-cavalry readiness & +6 Army Morale',
              effects: { morale: 6, authority: 4 }
            }
          ]
        }
      ],
      battleBriefing: 'HOLD THE LINE WITH HOLLOW SQUARES! Murad Bey’s Mameluke cavalry will charge fiercely across the open sand. Switch your infantry into Hollow Square [Key 3] before impact, shatter their horses on bayonets, then advance in Line/Column to take Embabeh!',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Gen. Bonaparte', marshalId: 'napoleon' },
        { type: 'fr_fusiliers', name: 'Desaix’s 1st Division', marshalId: 'desaix' },
        { type: 'fr_fusiliers', name: 'Bon’s 2nd Division' },
        { type: 'fr_fusiliers', name: 'Reynier’s 3rd Division' },
        { type: 'fr_voltigeurs', name: 'Dromedary Skirmishers' },
        { type: 'fr_artillery_12', name: 'Corner Gun Battery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Murad Bey & Retinue' },
        { type: 'ot_mamelukes', name: 'Golden Mameluke Guard' },
        { type: 'ot_mamelukes', name: 'Nile Shock Horsemen' },
        { type: 'ot_mamelukes', name: 'Cairo Bey Cavalry' },
        { type: 'ot_janissaries', name: 'Embabeh Garrison' },
        { type: 'ot_janissaries', name: 'Nile Flank Infantry' },
        { type: 'coalition_artillery', name: 'Embabeh Trench Guns' }
      ],
      victoryText: 'Wave after wave of proud Mamelukes breaks upon your walls of French steel! Yet joy dims weeks later when Admiral Nelson destroys your fleet at Aboukir Bay—trapping you in Egypt until dark whispers reach you: France is collapsing, and Joséphine is unfaithful.',
      defeatText: 'Broken squares scatter across the desert sands! Desaix fights a desperate rearguard back toward Alexandria.'
    },

    {
      id: 4,
      code: 'IV',
      year: '1799–1800',
      title: '18 Brumaire & Marengo',
      subtitle: 'The Coup, The Alps & Desaix’s Sunset Victory',
      location: 'Paris & Plain of Marengo',
      mapCoords: { x: 470, y: 430 },
      mapId: 'marengo_1800',
      enemyFaction: 'austria',
      rivalGeneral: 'melas',
      unlockMarshal: 'murat',
      unlockCodex: 'eighteen_brumaire',
      quote: '"My dear friend, the battle is completely lost—but it is only two o’clock; there is time to win another!" — Desaix',
      rewardGold: 950,
      narrativeBeats: [
        {
          speaker: 'Orangerie of Saint-Cloud — 18 Brumaire (Nov 1799)',
          mood: 'political',
          text: 'Abandoning Egypt aboard a swift frigate, you return to Paris as a savior. At Saint-Cloud, deputies scream "Outlaw him!" and lunge at you with daggers. Your brother Lucien draws a sword before the Grenadier guard and swears to pierce his own brother’s chest if you ever betray liberty. Your heart pounds.',
          choices: [
            {
              label: 'Order Murat’s bayonets to clear the chamber—seize supreme power as First Consul',
              hint: '+15 Imperial Authority, +400 Francs, +10 Murat Loyalty, +5 Coalition Threat',
              effects: { authority: 15, gold: 400, coalitionThreat: 5, marshalLoyalty: { murat: 10 } }
            },
            {
              label: 'Pledge a constitutional Consulate & reconcile moderates before marching to Italy',
              hint: '+10 Authority, +8 Army Morale, -5 Coalition Threat',
              effects: { authority: 10, morale: 8, coalitionThreat: -5 }
            }
          ]
        },
        {
          speaker: 'Great St. Bernard Pass — May 1800',
          mood: 'epic',
          text: 'To legitimize your rule, you haul cannons through hollowed pine trunks over snowbound Alpine cliffs into the Austrian rear! Yet at Marengo, General Melas surprises your scattered forces. By afternoon, French lines reel backward—until Louis Desaix races up from the south with fresh reserves.',
          choices: [
            {
              label: 'Unleash Desaix’s fresh column & Kellermann’s heavy Cuirassiers into the Austrian flank!',
              hint: 'Start Marengo with Cuirassiers & +6 Morale',
              effects: { freeUnit: 'fr_cuirassiers', morale: 6 }
            }
          ]
        }
      ],
      battleBriefing: 'Hold the Marengo farmhouse and Fontanone crossings against Melas’s numerically superior Austrians! At 45 seconds into battle, Desaix’s relief column arrives on your southwestern flank to launch the historic dusk counterstroke!',
      midBattleEvent: {
        triggerSeconds: 38,
        title: 'Desaix Arrives on the Field!',
        text: '"The battle is lost, but there is time to win another!" General Desaix’s fresh vanguard & heavy cavalry enter from the west!',
        spawns: [
          { type: 'fr_fusiliers', name: 'Desaix’s 9th Light Demi-Brigade', x: 160, y: 760, marshalId: 'desaix' },
          { type: 'fr_cuirassiers', name: 'Kellermann’s Heavy Cuirassiers', x: 180, y: 650, marshalId: 'murat' }
        ]
      },
      playerRoster: [
        { type: 'commander_napoleon', name: 'First Consul Bonaparte', marshalId: 'napoleon' },
        { type: 'fr_fusiliers', name: 'Victor’s Vanguard' },
        { type: 'fr_fusiliers', name: 'Lannes’ Corps', marshalId: 'lannes' },
        { type: 'fr_old_guard', name: 'Consular Guard Grenadiers' },
        { type: 'fr_voltigeurs', name: 'Chasseurs Skirmishers' },
        { type: 'fr_artillery_12', name: 'Consular Battery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Field Marshal Melas' },
        { type: 'au_whitecoats', name: 'Kaim’s Main Column' },
        { type: 'au_whitecoats', name: 'Haddik’s Division' },
        { type: 'au_whitecoats', name: 'Ott’s Flank Corps' },
        { type: 'au_hungarian_grenadiers', name: 'Zach’s Grenadier Reserve' },
        { type: 'coalition_artillery', name: 'Austrian Field Guns' },
        { type: 'coalition_artillery', name: 'Reserve Battery' }
      ],
      victoryText: 'Desaix leads the bayonet charge—and takes a musket ball straight through the heart. Kellermann’s cuirassiers smash General Zach’s shocked grenadiers! You weep for Desaix even as bells across France proclaim you First Consul for Life.',
      defeatText: 'Even Desaix’s desperate charge cannot stem the whitecoat tide. Your rule in Paris hangs by a thread.'
    },

    {
      id: 5,
      code: 'V',
      year: '1804–1805',
      title: 'The Sun of Austerlitz',
      subtitle: 'Imperial Coronation & The Masterpiece of Moravia',
      location: 'Notre-Dame de Paris & Pratzen Heights',
      mapCoords: { x: 640, y: 390 },
      mapId: 'austerlitz_1805',
      enemyFaction: 'russia',
      rivalGeneral: 'kutuzov',
      unlockMarshal: 'davout',
      unlockCodex: 'austerlitz_sun',
      quote: '"Before tomorrow evening, that army is mine!"',
      rewardGold: 1200,
      narrativeBeats: [
        {
          speaker: 'Cathedral of Notre-Dame — December 2, 1804',
          mood: 'imperial',
          text: 'Before Pope Pius VII and Europe’s stunned monarchs, you lift the golden laurel crown yourself and place it upon your own head—then crown Empress Joséphine. You forge the Marshalate, the Légion d’Honneur, and the Code Napoléon. Within months, Britain bankrolls Austria and Russia to crush the "Corsican upstart."',
          choices: [
            {
              label: 'Proclaim the Code Napoléon & meritocracy across all annexed provinces',
              hint: '+10 Imperial Authority, +300 Francs, unlocks Code Napoléon insight',
              effects: { authority: 10, gold: 300, unlockCodex: 'code_napoleon_codex' }
            },
            {
              label: 'Pour every franc into the Grand Camp at Boulogne—forging the Grande Armée',
              hint: '+10 Army Morale, free Young Guard cohort',
              effects: { morale: 10, freeUnit: 'fr_young_guard', authority: 5 }
            }
          ]
        },
        {
          speaker: 'Bivouac Before Austerlitz — December 1, 1805',
          mood: 'mastermind',
          text: 'Tsar Alexander and Emperor Francis overlook the Pratzen Heights with 85,000 men. You deliberately abandon the Heights and thin your southern flank at Telnitz—a glittering trap. As night falls, thousands of soldiers twist straw torches cheering the first anniversary of your coronation.',
          choices: [
            {
              label: 'Trust Davout’s Iron III Corps to hold Telnitz while Soult storms the fog-shrouded Heights!',
              hint: '+10 Davout Loyalty, mid-battle Davout flank surge unlocked',
              effects: { marshalLoyalty: { davout: 10 }, authority: 8, morale: 6 }
            }
          ]
        }
      ],
      battleBriefing: 'Hold Telnitz in the south with sparse forces while your main strike force under Soult and Lannes surges out of the morning mist straight up the Pratzen Heights! Davout’s Iron Corps arrives from Vienna at 40 seconds to seal the southern trap!',
      midBattleEvent: {
        triggerSeconds: 40,
        title: 'Marshal Davout’s III Corps Arrives!',
        text: 'After marching 70 miles in 48 hours from Vienna, Iron Marshal Davout slams into the Allied southern flank!',
        spawns: [
          { type: 'fr_fusiliers', name: 'Davout’s 108th Line', x: 220, y: 920, marshalId: 'davout' },
          { type: 'fr_hussars', name: 'Davout’s Chasseurs', x: 250, y: 840 }
        ]
      },
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I', marshalId: 'napoleon' },
        { type: 'fr_old_guard', name: 'Old Guard Imperial Reserve' },
        { type: 'fr_fusiliers', name: 'Soult’s Center Assault' },
        { type: 'fr_fusiliers', name: 'Lannes’ Northern Wing', marshalId: 'lannes' },
        { type: 'fr_young_guard', name: 'St. Hilaire’s Division' },
        { type: 'fr_cuirassiers', name: 'Murat’s Reserve Cuirassiers', marshalId: 'murat' },
        { type: 'fr_voltigeurs', name: 'Santon Hill Skirmishers' },
        { type: 'fr_artillery_12', name: 'Imperial Guard 12-Pdr Battery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Tsar Alexander & Kutuzov' },
        { type: 'ru_grenadiers', name: 'Russian Imperial Guard' },
        { type: 'ru_grenadiers', name: 'Pratzen Center Column' },
        { type: 'au_whitecoats', name: 'Buxhowden’s Southern Wing' },
        { type: 'au_whitecoats', name: 'Langeron’s Flank Column' },
        { type: 'ru_cossacks', name: 'Bagration’s Cossack Screen' },
        { type: 'coalition_artillery', name: 'Pratzen Ridge Battery' },
        { type: 'coalition_artillery', name: 'Allied Southern Guns' }
      ],
      victoryText: 'A blazing crimson winter sun pierces the Moravian fog—the Sun of Austerlitz! Cut in two, the Austro-Russian army shatters across frozen Satschan ponds. Prime Minister Pitt stares at the map of Europe: "Roll up that map; it will not be wanted these ten years."',
      defeatText: 'Kutuzov’s warnings were heeded—the Allies hold the Pratzen plateau and grind down your columns in bloody stalemate.'
    },

    {
      id: 6,
      code: 'VI',
      year: '1806–1807',
      title: 'Thunderbolt of Prussia',
      subtitle: 'Jena–Auerstedt, Friedland & The Raft at Tilsit',
      location: 'East Prussia — Alle River',
      mapCoords: { x: 740, y: 270 },
      mapId: 'friedland_1807',
      enemyFaction: 'prussia',
      rivalGeneral: 'blucher',
      unlockMarshal: 'ney',
      quote: '"Sire, Marshal Davout is winning the battle you think you are fighting!"',
      rewardGold: 1350,
      narrativeBeats: [
        {
          speaker: 'Berlin & Jena — Autumn 1806',
          mood: 'triumphant',
          text: 'Prussia demands war, confident in the ghost of Frederick the Great. In nineteen days you annihilate their entire kingdom: while you crush Hohenlohe at Jena, Marshal Davout defeats twice his numbers single-handedly at Auerstedt. In Berlin you decree the Continental System—economic war to strangle Britain.',
          choices: [
            {
              label: 'Award Davout Duke of Auerstedt & grant full honors to his III Corps',
              hint: '+12 Davout Loyalty, +5 Authority, +4 Army Morale',
              effects: { marshalLoyalty: { davout: 12 }, authority: 5, morale: 4 }
            },
            {
              label: 'Enforce strict Continental System tariffs across Prussia & Hanseatic ports',
              hint: '+550 Francs Treasury, +8 Coalition Threat',
              effects: { gold: 550, coalitionThreat: 8, authority: 4 }
            }
          ]
        },
        {
          speaker: 'Marshal Michel Ney — Friedland, June 14, 1807',
          mood: 'fierce',
          text: 'Russia refuses to bow. Across the Alle River, General Bennigsen traps his own army with a river and narrow bridges behind his back! You smile coldly: "It is the anniversary of Marengo. Ney—smash their left flank and seize the bridges!"',
          choices: [
            {
              label: 'Deploy Senarmont’s Massed Artillery forward to blast Russians at canister range!',
              hint: 'Artillery gets +8 Bonus Ammo & Ney gets +10 Loyalty',
              effects: { extraAmmo: 8, marshalLoyalty: { ney: 10 }, authority: 5 }
            }
          ]
        }
      ],
      battleBriefing: 'Pin the Prussian-Russian army against the Alle River in the east! Storm Posthenen Ridge, unleash Ney and your Polish Lancers, and seize the Friedland town bridges to trap the enemy without escape.',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I', marshalId: 'napoleon' },
        { type: 'fr_old_guard', name: 'Guard Chasseurs à Pied' },
        { type: 'fr_fusiliers', name: 'Ney’s Storming Corps', marshalId: 'ney' },
        { type: 'fr_fusiliers', name: 'Victor’s Reserve Corps' },
        { type: 'fr_lancers', name: 'Polish Vanguard Lancers' },
        { type: 'fr_cuirassiers', name: 'Latour-Maubourg Cuirassiers' },
        { type: 'fr_horse_artillery', name: 'Senarmont’s Advancing Guns' },
        { type: 'fr_artillery_12', name: 'Grand Battery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Blücher & Bennigsen Staff' },
        { type: 'pr_musketeers', name: 'Prussian Guard Division' },
        { type: 'pr_musketeers', name: 'East Prussian Musketeers' },
        { type: 'ru_grenadiers', name: 'Russian Center Grenadiers' },
        { type: 'pr_black_hussars', name: 'Death’s Head Black Hussars' },
        { type: 'ru_cossacks', name: 'Steppe Cossacks' },
        { type: 'coalition_artillery', name: 'Friedland River Battery' },
        { type: 'coalition_artillery', name: 'Alle Bank Guns' }
      ],
      victoryText: 'Driving the enemy into the swollen Alle, you stand atop the zenith of Europe. Days later on a curtained raft mid-river at Tilsit, Tsar Alexander greets you: "I hate the English as much as you do!"—and you smile: "Then peace is made."',
      defeatText: 'Blücher’s Prussian hussars and Russian infantry break out across the bridges before the trap snaps shut.'
    },

    {
      id: 7,
      code: 'VII',
      year: '1808–1809',
      title: 'Blood on the Danube',
      subtitle: 'The Spanish Ulcer & Battle of Wagram',
      location: 'Marchfeld, Near Vienna',
      mapCoords: { x: 635, y: 425 },
      mapId: 'wagram_1809',
      enemyFaction: 'austria',
      rivalGeneral: 'archduke_charles',
      unlockMarshal: 'massena',
      quote: '"In the space of an hour, I lost both my finest Marshal and my truest friend."',
      rewardGold: 1500,
      narrativeBeats: [
        {
          speaker: 'Imperial Chancellery — 1808–1809',
          mood: 'dark',
          text: 'Your empire stretches from Lisbon to Warsaw, yet cracks widen beneath the marble. Invading Spain ignites a ruthless guerrilla "Spanish Ulcer" draining 300,000 troops—while Talleyrand whispers treason behind closed doors. Sensing weakness, Archduke Charles strikes along the Danube. At bloody Aspern-Essling, a cannonball shatters Marshal Jean Lannes’s legs; he dies weeping in your arms.',
          choices: [
            {
              label: 'Divorce Joséphine for a Habsburg dynastic marriage to secure an heir & throne',
              hint: '+10 Authority, +600 Francs, -8 Coalition Threat, personal heartbreak (-4 Morale)',
              effects: { authority: 10, gold: 600, coalitionThreat: -8, morale: -4 }
            },
            {
              label: 'Refuse dynastic games—swear loyalty to the Old Guard & avenge Lannes on the Marchfeld!',
              hint: '+12 Army Morale, +8 Marshal Loyalty across board, +10 Coalition Threat',
              effects: { morale: 12, coalitionThreat: 10, authority: 6, freeUnit: 'fr_old_guard' }
            }
          ]
        },
        {
          speaker: 'Lobau Island Crossing — July 5, 1809',
          mood: 'grim',
          text: 'Masséna, scarred and battered, commands the river approaches from a carriage after a riding fall. Opposite the Russbach stream stands Archduke Charles—the finest Austrian general alive—waiting behind fortified earthworks. Only a colossal 100-gun Grand Battery and MacDonald’s giant square-column can crack his line.',
          choices: [
            {
              label: 'Mass 100 cannons hub-to-hub in the center to blast open Wagram!',
              hint: 'Bonus Horse Artillery joins battle & +10 Masséna Loyalty',
              effects: { freeUnit: 'fr_horse_artillery', marshalLoyalty: { massena: 10 } }
            }
          ]
        }
      ],
      battleBriefing: 'Cross the Russbach stream against Archduke Charles’s reformed Habsburg army! Contest Aderklaa village in the north while Davout and your Guard breach the fortified Wagram escarpment.',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I', marshalId: 'napoleon' },
        { type: 'fr_old_guard', name: 'Old Guard Grenadiers' },
        { type: 'fr_young_guard', name: 'Young Guard Tirailleurs' },
        { type: 'fr_fusiliers', name: 'Masséna’s IV Corps', marshalId: 'massena' },
        { type: 'fr_fusiliers', name: 'Davout’s Flank Corps', marshalId: 'davout' },
        { type: 'fr_cuirassiers', name: 'Nansouty’s Heavy Cavalry' },
        { type: 'fr_lancers', name: 'Polish Guard Lancers' },
        { type: 'fr_artillery_12', name: 'Wagram Grand Battery 1' },
        { type: 'fr_artillery_12', name: 'Wagram Grand Battery 2' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Archduke Charles' },
        { type: 'au_hungarian_grenadiers', name: 'Habsburg Reserve Grenadiers' },
        { type: 'au_hungarian_grenadiers', name: 'Prince John’s Elite' },
        { type: 'au_whitecoats', name: 'Bellegarde’s I Corps' },
        { type: 'au_whitecoats', name: 'Hohenzollern’s II Corps' },
        { type: 'au_whitecoats', name: 'Klenau’s Flank Corps' },
        { type: 'pr_black_hussars', name: 'Austrian Uhlans & Hussars' },
        { type: 'coalition_artillery', name: 'Russbach Escarpment Guns' },
        { type: 'coalition_artillery', name: 'Wagram Redoubt Battery' }
      ],
      victoryText: 'Through hideous smoke and 75,000 combined casualties, the French eagles crest the Russbach plateau. Austria sues for peace—yet you know the war was won by brute thunder, no longer effortless lightning. Worse, Europe watches and learns your tactics.',
      defeatText: 'Archduke Charles’s counterattack hurls MacDonald’s column back across the Danube bridges.'
    },

    {
      id: 8,
      code: 'VIII',
      year: '1812',
      title: 'Into the Abyss',
      subtitle: 'Borodino, Burning Moscow & The Frozen Berezina',
      location: '70 Miles West of Moscow, Russia',
      mapCoords: { x: 895, y: 230 },
      mapId: 'borodino_1812',
      enemyFaction: 'russia',
      rivalGeneral: 'kutuzov',
      unlockMarshal: 'poniatowski',
      unlockCodex: 'borodino_1812',
      quote: '"Of all my battles, the most terrible was that before Moscow. The French showed themselves worthy of victory, and the Russians worthy of being invincible."',
      rewardGold: 1650,
      narrativeBeats: [
        {
          speaker: 'Crossing the Niemen — June 1812',
          mood: 'ominous',
          text: 'Tsar Alexander breaks the Continental System. Against Caulaincourt’s desperate warnings, you assemble history’s largest host: 600,000 men—French, Poles, Germans, Italians—and cross into Russia. Kutuzov retreats deeper and deeper, scorching crops and villages. By September, heatstroke and typhus have bled half the army away.',
          choices: [
            {
              label: 'Rally Poniatowski’s loyal Polish V Corps & press forward to force battle at Borodino',
              hint: '+12 Poniatowski Loyalty, +1 Polish Lancers regiment',
              effects: { marshalLoyalty: { poniatowski: 12 }, freeUnit: 'fr_lancers', authority: 4 }
            },
            {
              label: 'Halt at Smolensk to build winter depots before advancing next spring',
              hint: '+400 Francs logistics saved, +5 Morale, yet winter snows still threaten',
              effects: { gold: 400, morale: 5, authority: 2 }
            }
          ]
        },
        {
          speaker: 'Before the Raevsky Redoubt — September 7, 1812',
          mood: 'tragic',
          text: 'Feverish and weary, you gaze across the mist-choked fields of Borodino. Murat and Ney beg you to unleash the Old Guard to seal a decisive annihilation. You hesitate—three thousand kilometers from Paris, can you gamble your last untouched reserve?',
          choices: [
            {
              label: 'Preserve the Old Guard initially, relying on Davout, Ney, and Prince Poniatowski',
              hint: 'Historical cautious path (+5 Authority, Guard stays resilient)',
              effects: { authority: 5 }
            },
            {
              label: 'Commit EVERYTHING at Borodino—order the Old Guard forward at the decisive hour!',
              hint: 'Gain extra Old Guard battalion in battle, +12 Coalition Threat if weakened',
              effects: { freeUnit: 'fr_old_guard', morale: 6, coalitionThreat: 10 }
            }
          ]
        }
      ],
      battleBriefing: 'Storm the Bagration Flèches in the south and the towering Raevsky Great Redoubt in the center under swirling Russian snow! Beware Don Cossacks raiding your artillery flank—keep infantry close and smash their center with coordinated cavalry and artillery.',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I', marshalId: 'napoleon' },
        { type: 'fr_old_guard', name: 'The Old Guard' },
        { type: 'fr_fusiliers', name: 'Davout’s I Corps', marshalId: 'davout' },
        { type: 'fr_fusiliers', name: 'Ney’s III Corps', marshalId: 'ney' },
        { type: 'fr_young_guard', name: 'Eugène’s IV Corps' },
        { type: 'fr_lancers', name: 'Poniatowski’s Polish Lancers', marshalId: 'poniatowski' },
        { type: 'fr_cuirassiers', name: 'Caulaincourt’s Cuirassiers', marshalId: 'murat' },
        { type: 'fr_artillery_12', name: 'Grand Battery of Borodino' },
        { type: 'fr_horse_artillery', name: 'Guard Horse Artillery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Kutuzov & Bagration' },
        { type: 'ru_grenadiers', name: 'Raevsky Redoubt Garrison' },
        { type: 'ru_grenadiers', name: 'Preobrazhensky Guard' },
        { type: 'ru_grenadiers', name: 'Bagration’s Flèches Force' },
        { type: 'ru_grenadiers', name: 'Tuchkov’s Utitsa Corps' },
        { type: 'ru_cossacks', name: 'Platov’s Don Cossacks' },
        { type: 'ru_cossacks', name: 'Uvarov’s Flanking Raiders' },
        { type: 'coalition_artillery', name: 'Great Redoubt Heavy Battery' },
        { type: 'coalition_artillery', name: 'Kurgan Ridge Guns' }
      ],
      victoryText: 'You seize the corpse-choked Redoubt and enter Moscow—only to find an empty ghost city bursting into flames! Five weeks waiting in vain for Alexander’s surrender doom the retreat. At -30°C, Ney’s rearguard and Dutch engineers at the frozen Berezina save a phantom remnant of 30,000 frostbitten ghosts.',
      defeatText: 'Russian squares refuse to break before Borodino’s earthworks; you withdraw westward into the oncoming blizzard.'
    },

    {
      id: 9,
      code: 'IX',
      year: '1813–1814',
      title: 'Battle of the Nations',
      subtitle: 'Leipzig, The Six Days & Farewell at Fontainebleau',
      location: 'Leipzig, Saxony',
      mapCoords: { x: 580, y: 315 },
      mapId: 'leipzig_1813',
      enemyFaction: 'prussia',
      rivalGeneral: 'blucher',
      quote: '"Soldiers of my Old Guard: I bid you farewell. Do not weep for me; serve France as faithfully as you served me."',
      rewardGold: 1800,
      narrativeBeats: [
        {
          speaker: 'Dresden & Saxony — October 1813',
          mood: 'desperate',
          text: 'All Europe rises. Russia, Prussia, Austria, Britain, and Sweden weave the Trachenberg Plan: avoid Napoleon directly, smash his marshals, and tighten the ring around Leipzig with 360,000 men against your 190,000 teenage conscripts and ragged veterans. Even Saxon allies secretly plan defection mid-battle.',
          choices: [
            {
              label: 'Anchor the defense on Probstheida village & promise Poniatowski a Marshal’s baton',
              hint: '+15 Poniatowski Loyalty, +8 Morale, extra Polish Lancers',
              effects: { marshalLoyalty: { poniatowski: 15 }, morale: 8, freeUnit: 'fr_lancers' }
            },
            {
              label: 'Prepare defensive bridges over the Elster River in case an ordered retreat is needed',
              hint: '+400 Francs, +6 Authority, safer operational reserve',
              effects: { gold: 400, authority: 6 }
            }
          ]
        },
        {
          speaker: 'Probstheida Ruins — October 18, 1813',
          mood: 'epic',
          text: 'Seven hundred Allied cannons shake the earth. Prussian, Russian, and Austrian armies surge from north, east, and south simultaneously. Amid the smoke, Ney and Marmont call for every available gun to hold the Elster crossing behind you.',
          choices: [
            {
              label: 'Stand beside the Guard in Probstheida and shatter the Coalition center!',
              hint: '+6 Army Morale across all units',
              effects: { morale: 6 }
            }
          ]
        }
      ],
      battleBriefing: 'You are outnumbered and surrounded on three fronts! Defend Probstheida Strongpoint and the Elster Crossing in the rear against relentless Coalition waves arriving from east, north, and south.',
      midBattleEvent: {
        triggerSeconds: 45,
        title: 'Allied Combined Assault!',
        text: 'Blücher’s Prussians and Russian Guard columns reinforce the Coalition offensive!',
        spawns: [
          { type: 'pr_black_hussars', name: 'Blücher’s Vanguard Cavalry', x: 1520, y: 200 },
          { type: 'ru_grenadiers', name: 'Barclay’s Reserve Column', x: 1560, y: 880 }
        ]
      },
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I', marshalId: 'napoleon' },
        { type: 'fr_old_guard', name: 'Old Guard Center Reserve' },
        { type: 'fr_young_guard', name: 'Marie-Louise Conscripts' },
        { type: 'fr_fusiliers', name: 'Victor’s Probstheida Hold' },
        { type: 'fr_fusiliers', name: 'MacDonald’s Line' },
        { type: 'fr_lancers', name: 'Marshal Poniatowski’s Guard', marshalId: 'poniatowski' },
        { type: 'fr_hussars', name: 'Murat’s Flanking Cavalry', marshalId: 'murat' },
        { type: 'fr_artillery_12', name: 'Probstheida Grand Battery' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Schwarzenberg & Blücher' },
        { type: 'pr_musketeers', name: 'Yorck’s Prussian Corps' },
        { type: 'pr_musketeers', name: 'Kleist’s Storm Column' },
        { type: 'ru_grenadiers', name: 'Barclay’s Russians' },
        { type: 'au_whitecoats', name: 'Colloredo’s Austrians' },
        { type: 'au_hungarian_grenadiers', name: 'Bianchi’s Grenadiers' },
        { type: 'pr_black_hussars', name: 'Prussian Cavalry' },
        { type: 'coalition_artillery', name: 'Allied Northern Guns' },
        { type: 'coalition_artillery', name: 'Allied Southern Guns' }
      ],
      victoryText: 'Against staggering odds you break the encirclement at Probstheida and fight back to France—yet even after dazzling Six Days victories in Champagne, Ney and the marshals force your abdication at Fontainebleau when Paris falls. Kissing the Imperial Eagle farewell, you sail in exile to tiny Elba.',
      defeatText: 'A panicked corporal blows the Elster Bridge prematurely, stranding Poniatowski to drown in full armor. France lies open; you abdicate at Fontainebleau for Elba.'
    },

    {
      id: 10,
      code: 'X',
      year: '1815–1821',
      title: 'The Hundred Days & Waterloo',
      subtitle: 'Flight of the Eagle, Mont-Saint-Jean & St. Helena',
      location: 'Waterloo, Belgium',
      mapCoords: { x: 420, y: 315 },
      mapId: 'waterloo_1815',
      enemyFaction: 'britain',
      rivalGeneral: 'wellington',
      unlockCodex: 'waterloo_st_helena',
      quote: '"Soldiers of the 5th! If there is one among you who wishes to kill his Emperor, here I am!"',
      rewardGold: 2500,
      isFinalChapter: true,
      narrativeBeats: [
        {
          speaker: 'Laffrey Meadow — March 7, 1815',
          mood: 'legendary',
          text: 'Ten months on Elba are unbearable. With 1,000 loyal Guardsmen you land in France and march north. Outside Grenoble, royalist troops block the pass, muskets leveled. Alone, wearing your grey greatcoat, you walk straight toward their bayonets and throw open your coat. Marshal Ney—who swore to bring you to Paris in an iron cage—melts into tears and embraces you.',
          choices: [
            {
              label: 'Rally Ney, embrace France, and strike north before Wellington & Blücher unite!',
              hint: '+15 Ney Loyalty, +10 Army Morale, free Old Guard Chasseurs',
              effects: { marshalLoyalty: { ney: 15 }, morale: 10, freeUnit: 'fr_old_guard' }
            },
            {
              label: 'Leave Marshal Davout in Paris to secure government & send elite Cuirassiers forward',
              hint: '+10 Authority, free Heavy Cuirassiers battalion',
              effects: { authority: 10, freeUnit: 'fr_cuirassiers' }
            }
          ]
        },
        {
          speaker: 'Le Caillou Farmhouse — Rainy Dawn, June 18, 1815',
          mood: 'fateful',
          text: 'Torrential rain turns the Belgian clay into thick mud. You delay until 11:30 AM for the earth to dry so cannonballs can ricochet—fatal hours during which Blücher’s Prussians march from Wavre toward your right flank! Ahead, behind the Mont-Saint-Jean ridge, the Duke of Wellington waits in stony silence.',
          choices: [
            {
              label: 'Launch combined infantry-cavalry pressure on La Haye Sainte first—avoid wasting horse unsupported!',
              hint: '+6 Tactical Discipline (+12% Artillery Accuracy today)',
              effects: { authority: 6 }
            },
            {
              label: 'Unleash D’Erlon’s massive assault & Ney’s thunderous cavalry charges immediately!',
              hint: '+8 Ney Loyalty, +15% Charge impact today',
              effects: { marshalLoyalty: { ney: 8 }, morale: 5 }
            }
          ]
        }
      ],
      battleBriefing: 'The fate of Europe hangs on Mont-Saint-Jean! Seize La Haye Sainte and Hougoumont, shatter Wellington’s redcoat squares with concentrated artillery before attacking, and guard your northern/eastern flank—for at 50 seconds, BLÜCHER’S PRUSSIANS WILL ARRIVE!',
      midBattleEvent: {
        triggerSeconds: 50,
        title: 'Blücher’s Prussians Emerge from the Woods!',
        text: '"Vorwärts, Kinder!" Marshal Blücher’s Prussian vanguard pours onto the northeastern flank to rescue Wellington!',
        spawns: [
          { type: 'pr_musketeers', name: 'Bülow’s IV Prussian Corps', x: 1620, y: 180 },
          { type: 'pr_black_hussars', name: 'Prussian Pursuit Hussars', x: 1550, y: 140 }
        ]
      },
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I', marshalId: 'napoleon' },
        { type: 'fr_old_guard', name: 'Old Guard (Last Reserve)' },
        { type: 'fr_old_guard', name: 'Chasseurs of the Guard' },
        { type: 'fr_young_guard', name: 'Young Guard (Plancenoit)' },
        { type: 'fr_fusiliers', name: 'D’Erlon’s 1st Corps', marshalId: 'ney' },
        { type: 'fr_fusiliers', name: 'Reille’s 2nd Corps' },
        { type: 'fr_voltigeurs', name: 'Hougoumont Skirmishers' },
        { type: 'fr_cuirassiers', name: 'Milhaud’s Heavy Cuirassiers', marshalId: 'murat' },
        { type: 'fr_lancers', name: 'Red Lancers of the Guard' },
        { type: 'fr_artillery_12', name: 'Grand Battery of Waterloo' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Duke of Wellington' },
        { type: 'gb_redcoats', name: '1st Foot Guards (Maitland)' },
        { type: 'gb_redcoats', name: 'Picton’s Highlanders' },
        { type: 'gb_redcoats', name: 'Hougoumont Coldstream Guards' },
        { type: 'gb_95th_rifles', name: '95th Rifles (La Haye Sainte)' },
        { type: 'gb_scots_greys', name: 'Union Brigade (Scots Greys)' },
        { type: 'pr_musketeers', name: 'Allied Dutch-Belgian Line' },
        { type: 'coalition_artillery', name: 'Mont-Saint-Jean Ridge Guns' },
        { type: 'coalition_artillery', name: 'Wellington’s Left Battery' }
      ],
      victoryText: 'ALTERNATE HISTORY TRIUMPH! Your Grand Battery breaks Wellington’s squares before Blücher can close the vise, and La Vieille Garde plants the golden Eagle atop Mont-Saint-Jean! Europe reels in shock—yet even a master of war knows seven Coalitions still gather unless diplomacy crowns your sword.',
      defeatText: 'HISTORICAL EPILOGUE — The Middle Guard recoils before Maitland’s Guards as Blücher sweeps your flank. "La Garde recule!" Exiled to storm-swept St. Helena in the South Atlantic until May 5, 1821, you dictate your memoirs beneath the willows—leaving behind the Code Napoléon and an immortal legend.'
    }
  ];

  NG.CAMPAIGN_CHAPTERS = CAMPAIGN_CHAPTERS;
})(window);
