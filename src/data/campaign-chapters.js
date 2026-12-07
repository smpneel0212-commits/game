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
      napoleonRank: 'Artillery Captain (Age 24)',
      mounted: false,
      uniformStyle: 'captain',
      mapCoords: { x: 430, y: 495 },
      mapId: 'toulon_1793',
      enemyFaction: 'britain',
      rivalGeneral: 'mulgrave',
      startingReinforcements: ['fr_fusiliers', 'fr_artillery_12'],
      unlockMarshal: 'berthier',
      unlockCodex: 'siege_toulon',
      quote: '"I was born when Corsica was dying. Every Frenchman laughed at my name—until I gave them cannon fire."',
      rewardGold: 550,
      tentCompanion: {
        npc: 'berthier',
        name: 'Capt. Alexandre Berthier',
        prompt: '"Citizen Captain Bonaparte, your boots are soaked through and the Jacobin deputies distrust Corsican officers. Why do you stare so intently at Fort Mulgrave through the rain?"',
        replies: [
          {
            label: '"Look at the harbor mouth, Berthier. Take that single hill, and Hood’s British fleet burns."',
            response: '"By God... while the generals throw men at the walls, you aim at the fleet’s throat! I will draw the battery maps tonight."',
            effects: { heroXp: 35, stat: { tactics: 1 }, marshalLoyalty: { berthier: 8 } }
          },
          {
            label: '"Let them laugh at my accent. Tonight I go over the parapet with a saber in hand."',
            response: '"Then every gunner in the trench will follow you into hell, Captain."',
            effects: { heroXp: 35, stat: { martial: 1 }, morale: 4 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Your Childhood Memory — Brienne Military School (1784)',
          mood: 'reflective',
          text: 'You are nine years old in a cold Champagne courtyard. Noble French cadets shove you into the snow, mocking your ragged uniform and Corsican vowels: "Go back to your goat rock, Buonaparte!" Your knuckles tighten around a frozen snowball. How do you carve the soul of the man you will become?',
          choices: [
            {
              label: 'Charge straight into the largest noble boy—bleed, fight, and earn their fear!',
              hint: '+2 Martial (Stronger Saber & HP), +25 Hero XP, Trait: Corsican Fire',
              effects: { heroXp: 25, stat: { martial: 2 }, authority: 4, trait: 'Corsican Fire' }
            },
            {
              label: 'Organize the quiet outcasts into an icy snowball fort and crush them with flanking geometry',
              hint: '+2 Tactics (Stronger Artillery & Sight), +25 Hero XP, Trait: Artillery Prodigy',
              effects: { heroXp: 25, stat: { tactics: 2 }, authority: 5, trait: 'Artillery Prodigy', artilleryBonus: 0.08 }
            }
          ]
        },
        {
          speaker: 'Toulon Siege Trenches — Rainy Night, December 1793',
          mood: 'urgent',
          text: 'Nine years later, you stand ankle-deep in black Toulon mud as a 24-year-old Artillery Captain. Royalist traitors have handed the port to Britain’s Royal Navy. Cowardly Revolutionary generals demand impossible frontal charges. You slam your brass compass onto the soggy map: "Fort Mulgrave—Little Gibraltar—is the key to Toulon!"',
          choices: [
            {
              label: 'Personally haul 24-pounders under enemy fire into the exposed "Battery of the Fearless"',
              hint: '+1 Tactics, +1 Willpower, +6 Artillery Ammo, +8 Berthier Bond',
              effects: { heroXp: 30, stat: { tactics: 1, willpower: 1 }, authority: 6, extraAmmo: 6, marshalLoyalty: { berthier: 8 } }
            },
            {
              label: 'Join the vanguard storming party yourself with drawn sword and pistol!',
              hint: '+1 Martial, +1 Charisma, Bonus Fusiliers Regiment, +5 Morale',
              effects: { heroXp: 30, stat: { martial: 1, charisma: 1 }, authority: 4, morale: 5, freeUnit: 'fr_fusiliers' }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Fight on foot as Captain Bonaparte! Use [WASD] to advance through the rain, [Left-Click] to slash with your sword or fire your flintlock pistol, and press [Q] to personally sight artillery salvos onto Fort Mulgrave while leading your battalions uphill!',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Capt. Napoleon Bonaparte', marshalId: 'napoleon' },
        { type: 'fr_fusiliers', name: '1st Volunteers of Toulon' },
        { type: 'fr_fusiliers', name: '2nd Line Battalion' },
        { type: 'fr_voltigeurs', name: 'Corsican Chasseurs' },
        { type: 'fr_artillery_12', name: 'Battery of the Fearless' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Gen. O’Hara’s Garrison' },
        { type: 'gb_redcoats', name: 'Royal Scots Garrison' },
        { type: 'gb_redcoats', name: '11th Regiment of Foot' },
        { type: 'gb_95th_rifles', name: 'Naval Sharpshooters' },
        { type: 'coalition_artillery', name: 'Fort Mulgrave Rampart Guns' }
      ],
      victoryText: 'A British sergeant’s bayonet tears into your thigh, soaking your breeches crimson—yet you refuse to leave the rampart until the Tricolor rises above Little Gibraltar! Admiral Hood’s fleet burns in the harbor. At 24, Paris promotes you straight to Brigadier General.',
      defeatText: 'Bleeding from a bayonet wound below Fort Mulgrave, your gunners drag you back through the mud—yet your sheer audacity catches the eye of Paris.'
    },

    {
      id: 2,
      code: 'II',
      year: '1796–1797',
      title: 'The Whirlwind of Italy',
      subtitle: 'Joséphine, Lodi Bridge & The Little Corporal',
      location: 'Paris Salon & Adda River, Lombardy',
      napoleonRank: 'Commander-in-Chief, Army of Italy (Age 26)',
      mounted: true,
      uniformStyle: 'general',
      mapCoords: { x: 495, y: 475 },
      mapId: 'lodi_1796',
      enemyFaction: 'austria',
      rivalGeneral: 'beaulieu',
      unlockMarshal: 'lannes',
      unlockCodex: 'army_of_italy',
      quote: '"Soldiers! You are naked, ill-fed! I will lead you into the most fertile plains in the world!"',
      rewardGold: 700,
      tentCompanion: {
        npc: 'josephine',
        name: 'Joséphine Bonaparte (Sealed Letter)',
        prompt: 'You break the wax seal of a perfumed letter from Paris. Joséphine writes charmingly of high-society salons—yet whispers reach you that she lingers with dashing cavalry officers while you sleep in wet Italian barns.',
        replies: [
          {
            label: 'Write back with blazing devotion: "Every victory I win is laid at your feet, mi dolce amor."',
            response: 'Your passion burns twice as fierce—driving you to conquer all of Italy just to win her gaze.',
            effects: { heroXp: 35, stat: { charisma: 1 }, relationship: { josephine: 12 }, morale: 4 }
          },
          {
            label: 'Lock your heart in iron—channel every ounce of wounded pride into war!',
            response: 'Cold fury settles over your brow. No woman and no Austrian army shall ever command your heart.',
            effects: { heroXp: 35, stat: { willpower: 1 }, relationship: { josephine: -8 }, authority: 5 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Nice Headquarters — March 1796',
          mood: 'inspiring',
          text: 'Barely forty-eight hours after wedding Joséphine, you ride into Nice to command 37,000 starving, barefoot veterans. Grizzled division generals tower over your gaunt 26-year-old frame, sneering behind gloved hands. You step up to the wooden table and meet their eyes without blinking.',
          choices: [
            {
              label: 'Walk out among the ragged privates, inspect their muskets, and roar your famous proclamation!',
              hint: '+2 Charisma, +8 Army Morale, +30 Hero XP, +8 Authority',
              effects: { heroXp: 30, stat: { charisma: 2 }, authority: 8, morale: 8, gold: 150 }
            },
            {
              label: 'Arrest crooked army suppliers on the spot & distribute silver coin directly to troops',
              hint: '+1 Willpower, +350 Francs, +10 Berthier Loyalty',
              effects: { heroXp: 30, stat: { willpower: 1 }, gold: 350, authority: 5, marshalLoyalty: { berthier: 10 } }
            }
          ]
        },
        {
          speaker: 'Colonel Jean Lannes — Approach to Lodi Bridge',
          mood: 'action',
          text: 'Before you spans the narrow 170-meter wooden bridge of Lodi across the Adda River—swept by fourteen loaded Austrian cannons! Colonel Jean Lannes, grinning through powder smoke, salutes you: "Give the signal, General, and you and I will sprint straight down their throats!"',
          choices: [
            {
              label: 'Send Hussars upstream to ford while you & Lannes sprint across the bridge head-on!',
              hint: '+1 Martial, Free Hussars Regiment, +12 Lannes Bond',
              effects: { heroXp: 35, stat: { martial: 1 }, freeUnit: 'fr_hussars', marshalLoyalty: { lannes: 12 }, relationship: { lannes: 12 } }
            },
            {
              label: 'Aim your personal battery down the bridge first, then ride across in smoke!',
              hint: '+1 Tactics, Free 12-Pounder Battery',
              effects: { heroXp: 35, stat: { tactics: 1 }, freeUnit: 'fr_artillery_12' }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Ride into battle alongside Colonel Lannes! Gallop across the Adda River bridge or ford the river flank with [WASD], cut down Austrian gunners with your Saber, and press [E] "Follow Your Emperor!" to lead your demi-brigades straight into the East Bank Redoubt!',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Gen. Bonaparte (Mounted)', marshalId: 'napoleon' },
        { type: 'fr_fusiliers', name: '32nd Demi-Brigade' },
        { type: 'fr_fusiliers', name: 'Lannes’ Grenadiers', marshalId: 'lannes' },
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
      victoryText: 'Side by side with Lannes through blinding canister fire, you seize the bridge! That night your cheering grenadiers playfully promote you to "Le Petit Caporal"—the Little Corporal. For the first time, as stars glitter over Lombardy, you whisper to yourself: "I am meant for greatness."',
      defeatText: 'Habsburg grapeshot sweeps the wooden planks crimson. You pull back with Lannes to regroup along the western bank.'
    },

    {
      id: 3,
      code: 'III',
      year: '1798–1799',
      title: 'Shadows of the Nile',
      subtitle: 'Desert Squares, Plague & Whispers from Paris',
      location: 'Embabeh, Near Cairo, Egypt',
      napoleonRank: 'Commander of the Orient (Age 29)',
      mounted: true,
      uniformStyle: 'general',
      mapCoords: { x: 840, y: 760 },
      mapId: 'pyramids_1798',
      enemyFaction: 'ottoman',
      rivalGeneral: 'murad_bey',
      unlockMarshal: 'desaix',
      unlockCodex: 'egypt_rosetta',
      quote: '"Soldiers! From the summits of these pyramids, forty centuries look down upon you!"',
      rewardGold: 850,
      tentCompanion: {
        npc: 'lannes',
        name: 'Gen. Jean Lannes & Junot',
        prompt: 'Beneath desert stars, Junot accidentally slips and confirms the rumor crushing your soul: Joséphine is openly seen in Paris with young Hippolyte Charles. Lannes places a steady hand on your shoulder.',
        replies: [
          {
            label: '"Then I will divorce her the day I touch French soil!" (Tear off her miniature portrait)',
            response: 'Your pride hardens into pure obsidian. From this night onward, France and Destiny alone hold your loyalty.',
            effects: { heroXp: 40, stat: { willpower: 2 }, relationship: { josephine: -15, lannes: 10 }, authority: 6 }
          },
          {
            label: '"Say no more, Lannes. Let the Nile wash away personal weakness—tomorrow we fight Murad Bey."',
            response: 'Lannes nods quietly. "Say the word, General, and we carve our names beside Alexander’s."',
            effects: { heroXp: 40, stat: { charisma: 1, martial: 1 }, relationship: { lannes: 10 }, morale: 5 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Egyptian Desert March — July 1798',
          mood: 'austere',
          text: 'You slip past Nelson’s fleet and march 38,000 men and 167 scholars into Egypt. Thirst drives soldiers into mirages; your boots blister in scorching sand. Suddenly, a blinding wall of silk banners, golden shields, and Arabian stallions crests the dunes—6,000 Mameluke horsemen under Murad Bey!',
          choices: [
            {
              label: 'Order every division into Hollow Squares—with scholars and donkeys sheltered inside!',
              hint: '+1 Tactics, +1 Charisma, +10 Desaix Bond, +150 Francs',
              effects: { heroXp: 35, stat: { tactics: 1, charisma: 1 }, authority: 6, marshalLoyalty: { desaix: 10 }, gold: 150 }
            },
            {
              label: 'Ride out front alongside your Chasseurs to draw the Mameluke vanguard onto French bayonets',
              hint: '+2 Martial, Free Hussars Squadron',
              effects: { heroXp: 35, stat: { martial: 2 }, freeUnit: 'fr_hussars', authority: 4 }
            }
          ]
        },
        {
          speaker: 'Before the Great Pyramids — July 21, 1798',
          mood: 'tense',
          text: 'You raise your gloved hand toward the ancient limestone peaks shimmering in heat haze and address your men—while in the Jaffa lazaretto days later, you will even touch plague-stricken soldiers bare-handed so they do not die in terror. Today, steel meets scimitar.',
          choices: [
            {
              label: '"Forty centuries look down upon you! Form Square [Key F] and hold fire until thirty paces!"',
              hint: '+1 Willpower, +8 Army Morale',
              effects: { heroXp: 30, stat: { willpower: 1 }, morale: 8, authority: 5 }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Ride amidst your infantry squares! Press [F] near your regiments to rapidly snap them into Hollow Squares before Murad Bey’s Mamelukes crash into them, fire your pistol at charging Beys, and personally lead the counter-charge on Embabeh!',
      playerRoster: [
        { type: 'commander_napoleon', name: 'Gen. Bonaparte (Orient)', marshalId: 'napoleon' },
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
      victoryText: 'Mameluke horsemen shatter like spray against your bayonet walls! Yet victory turns bittersweet when Nelson annihilates your fleet at Aboukir Bay—leaving you marooned until alarming dispatches reach Cairo: France is losing Italy, and the Republic is rotting from within.',
      defeatText: 'Broken squares scatter in blinding sandstorms! Only Desaix’s disciplined rearguard prevents total annihilation.'
    },

    {
      id: 4,
      code: 'IV',
      year: '1799–1800',
      title: '18 Brumaire & Marengo',
      subtitle: 'Seizing France, Forgiving Joséphine & Crossing the Alps',
      location: 'Paris & Plain of Marengo',
      napoleonRank: 'First Consul of France (Age 30)',
      mounted: true,
      uniformStyle: 'consul',
      mapCoords: { x: 470, y: 430 },
      mapId: 'marengo_1800',
      enemyFaction: 'austria',
      rivalGeneral: 'melas',
      unlockMarshal: 'murat',
      unlockCodex: 'eighteen_brumaire',
      quote: '"The battle is completely lost—but it is only two o’clock; there is time to win another!" — Desaix',
      rewardGold: 950,
      tentCompanion: {
        npc: 'josephine',
        name: 'Joséphine (Locked Door at Rue Chantereine)',
        prompt: 'Returned secretly from Egypt, you lock the bedroom door on Joséphine. She sobs outside for hours with her children Hortense and Eugène begging forgiveness.',
        replies: [
          {
            label: 'Unlock the door—forgive her, embrace her tears, and stride together toward power',
            response: 'Your heart softens once more. Joséphine becomes your fiercest political ally in Parisian salons.',
            effects: { heroXp: 40, stat: { charisma: 1 }, relationship: { josephine: 20 }, authority: 4 }
          },
          {
            label: 'Accept her back only as a political consort—your heart belongs solely to the Tricolor',
            response: 'She dries her eyes beside you, knowing the tender Corsican boy is gone forever.',
            effects: { heroXp: 40, stat: { willpower: 1 }, relationship: { josephine: -5 }, authority: 8 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Orangerie of Saint-Cloud — 18 Brumaire (Nov 1799)',
          mood: 'political',
          text: 'You stride straight into the shouting Council of Five Hundred. Deputies grab your collar screaming "Down with the Tyrant! Outlaw him!" Daggers flash! Your brother Lucien races outside to the Grenadiers, points a sword at your chest, and swears to kill you himself if you betray liberty. The room holds its breath.',
          choices: [
            {
              label: 'Command Murat: "Clear this chamber of traitors!"—take absolute power as First Consul!',
              hint: '+2 Willpower, +400 Francs, +15 Authority, +10 Murat Bond, +5 Coalition Threat',
              effects: { heroXp: 40, stat: { willpower: 2 }, authority: 15, gold: 400, coalitionThreat: 5, marshalLoyalty: { murat: 10 } }
            },
            {
              label: 'Stand calm before the bayonets, swear a Consular Constitution, and walk out unbowed',
              hint: '+2 Charisma, +8 Army Morale, -5 Coalition Threat',
              effects: { heroXp: 40, stat: { charisma: 2 }, authority: 10, morale: 8, coalitionThreat: -5 }
            }
          ]
        },
        {
          speaker: 'Great St. Bernard Pass — May 1800',
          mood: 'epic',
          text: 'Riding a hardy Alpine mule wrapped in your cloak, you haul cannons through hollowed pine trunks over icy precipices into Austria’s rear! Yet at Marengo, General Melas surprises your scattered corps. Your Consular Guard bleeds backward—until Louis Desaix races onto the plain at dusk.',
          choices: [
            {
              label: 'Mount Marengo, rally beside Desaix and Kellermann’s Cuirassiers, and ride into the counterattack!',
              hint: '+1 Martial, Free Heavy Cuirassiers, +6 Army Morale',
              effects: { heroXp: 35, stat: { martial: 1 }, freeUnit: 'fr_cuirassiers', morale: 6 }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: You are First Consul Bonaparte! Hold the Marengo farmhouse under Austrian fire until General Desaix arrives at 38s—then lead Desaix’s fresh column and Kellermann’s Cuirassiers in a personal charge [E] to snatch victory from defeat!',
      midBattleEvent: {
        triggerSeconds: 38,
        title: 'Desaix Arrives on the Field!',
        text: '"The battle is lost, Sire—but there is time to win another!" Desaix’s 9th Light & Kellermann’s Cuirassiers charge in from the west!',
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
      victoryText: 'Desaix cries "Forward!" and takes a fatal musket ball through the chest just as Kellermann’s steel horsemen shatter Zach’s column! That evening, looking at Desaix’s bloodstained coat, you weep silently: "Why am I not permitted to weep?"',
      defeatText: 'Even Desaix’s heroic arrival cannot break Melas’s iron columns. Your Consulate wobbles in Paris.'
    },

    {
      id: 5,
      code: 'V',
      year: '1804–1805',
      title: 'The Sun of Austerlitz',
      subtitle: 'Crowning Yourself Emperor & Shattering Two Emperors',
      location: 'Notre-Dame de Paris & Pratzen Heights',
      napoleonRank: 'Emperor of the French (Age 36)',
      mounted: true,
      uniformStyle: 'emperor',
      mapCoords: { x: 640, y: 390 },
      mapId: 'austerlitz_1805',
      enemyFaction: 'russia',
      rivalGeneral: 'kutuzov',
      unlockMarshal: 'davout',
      unlockCodex: 'austerlitz_sun',
      quote: '"Before tomorrow evening, that army is mine!"',
      rewardGold: 1200,
      tentCompanion: {
        npc: 'davout',
        name: 'Marshal Louis-Nicolas Davout',
        prompt: 'Midnight before Austerlitz. You walk incognito through the freezing bivouac in your grey greatcoat; soldiers recognize you and light thousands of straw torches cheering your coronation anniversary. Davout adjusts his spectacles beside the fire.',
        replies: [
          {
            label: '"Davout, hold Telnitz with bare teeth—I will smash their center on Pratzen Heights at dawn."',
            response: '"My III Corps has marched seventy miles from Vienna, Sire. We will not yield an inch of snow."',
            effects: { heroXp: 50, stat: { tactics: 1, willpower: 1 }, marshalLoyalty: { davout: 12 } }
          },
          {
            label: 'Sit among the grognards by the campfire, share a crust of bread, and promise them immortality',
            response: 'A deafening roar of "Vive l’Empereur!" rolls across the Moravian mist into the Allied camp.',
            effects: { heroXp: 50, stat: { charisma: 2 }, morale: 6 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Cathedral of Notre-Dame — December 2, 1804',
          mood: 'imperial',
          text: 'Under vaulting gothic arches, Pope Pius VII holds the golden laurel crown. Europe expects you to kneel before the Church. Instead, you step forward, take the crown in your own hands, place it atop your own brow—and gently crown Joséphine Empress of the French.',
          choices: [
            {
              label: 'Proclaim the Code Napoléon across Europe: equality under law and meritocracy!',
              hint: '+1 Charisma, +1 Willpower, +300 Francs, Unlocks Code Napoléon Codex',
              effects: { heroXp: 40, stat: { charisma: 1, willpower: 1 }, authority: 10, gold: 300, unlockCodex: 'code_napoleon_codex' }
            },
            {
              label: 'Raise the Golden Eagles at Boulogne—forge the finest war machine since Rome!',
              hint: '+2 Martial, Free Young Guard Cohort, +8 Morale',
              effects: { heroXp: 40, stat: { martial: 2 }, morale: 8, freeUnit: 'fr_young_guard', authority: 5 }
            }
          ]
        },
        {
          speaker: 'Pratzen Heights Mist — Dawn, December 2, 1805',
          mood: 'mastermind',
          text: 'Thick white fog blankets the valley below. Tsar Alexander and Emperor Francis swallow your bait—marching off the central Pratzen Heights to attack your thin southern flank! You turn to Marshal Soult atop your white charger Marengo: "How long to reach the summit?" "Twenty minutes, Sire." "Wait another quarter hour."',
          choices: [
            {
              label: '"Now! Punch through the mist and cut their army in half!"',
              hint: '+2 Tactics, +10 Davout Bond, +6 Army Morale',
              effects: { heroXp: 45, stat: { tactics: 2 }, marshalLoyalty: { davout: 10 }, authority: 8, morale: 6 }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Emperor Napoleon at the peak of genius! Hold Telnitz on your southern flank until Iron Marshal Davout arrives at 40s, while YOU lead Soult and Lannes up the fog-shrouded Pratzen Heights with [Q] Artillery Salvos and [E] Vanguard Charges!',
      midBattleEvent: {
        triggerSeconds: 40,
        title: 'Marshal Davout’s III Corps Arrives!',
        text: '"Sire, III Corps reports for battle!" Iron Marshal Davout slams into the Allied southern flank!',
        spawns: [
          { type: 'fr_fusiliers', name: 'Davout’s 108th Line', x: 220, y: 920, marshalId: 'davout' },
          { type: 'fr_hussars', name: 'Davout’s Chasseurs', x: 250, y: 840 }
        ]
      },
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I (Marengo)', marshalId: 'napoleon' },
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
      victoryText: 'A blazing crimson sun splits the Moravian mist! You carve the Austro-Russian host in two and ride triumphantly across Pratzen Plateau as the greatest captain of the age.',
      defeatText: 'Kutuzov convinces Alexander to keep the Heights; your assault bogs down in costly stalemate.'
    },

    {
      id: 6,
      code: 'VI',
      year: '1806–1807',
      title: 'Thunderbolt of Prussia',
      subtitle: 'Jena–Auerstedt, Friedland & The Raft at Tilsit',
      location: 'Berlin & East Prussia',
      napoleonRank: 'Master of Europe (Age 37)',
      mounted: true,
      uniformStyle: 'emperor',
      mapCoords: { x: 740, y: 270 },
      mapId: 'friedland_1807',
      enemyFaction: 'prussia',
      rivalGeneral: 'blucher',
      unlockMarshal: 'ney',
      quote: '"Give Marshal Davout every honor—he crushed twice his numbers while wearing half-blind spectacles!"',
      rewardGold: 1350,
      tentCompanion: {
        npc: 'ney',
        name: 'Marshal Michel Ney',
        prompt: 'Fiery red-haired Marshal Ney paces your pavilion, impatient after Jena. "Sire, the Russians stand with the Alle River directly at their backs at Friedland! Give me my infantry and I will shove Bennigsen into the water!"',
        replies: [
          {
            label: '"Go forward, Ney—you are the Bravest of the Brave! Senarmont’s guns will blast the path!"',
            response: 'Ney slams his fist onto his cuirass, eyes blazing with ferocious loyalty.',
            effects: { heroXp: 45, stat: { martial: 1, charisma: 1 }, marshalLoyalty: { ney: 12 } }
          },
          {
            label: '"Careful, Ney. Hold alignment with Lannes—do not outrun your supporting batteries."',
            response: 'Ney grumbles, yet respects the cold surgical precision in your eyes.',
            effects: { heroXp: 45, stat: { tactics: 2 }, authority: 5 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Sanssouci Palace, Berlin — Autumn 1806',
          mood: 'triumphant',
          text: 'You ride straight through Berlin’s Brandenburg Gate in nineteen days. Standing before Frederick the Great’s tomb at Potsdam, you bow quietly to your aides: "Hats off, gentlemen. If he were still alive, we should not be here." Now, you decide how to bend Europe to your will.',
          choices: [
            {
              label: 'Honor Marshal Davout as Duke of Auerstedt & lift Poland toward liberation',
              hint: '+1 Charisma, +1 Willpower, +12 Davout Loyalty, +4 Morale',
              effects: { heroXp: 45, stat: { charisma: 1, willpower: 1 }, marshalLoyalty: { davout: 12 }, authority: 5, morale: 4 }
            },
            {
              label: 'Issue the Berlin Decree—Continental System blockade to choke Britain’s gold!',
              hint: '+1 Tactics, +550 Francs Treasury, +8 Coalition Threat',
              effects: { heroXp: 45, stat: { tactics: 1 }, gold: 550, coalitionThreat: 8, authority: 4 }
            }
          ]
        },
        {
          speaker: 'Friedland Ridge — June 14, 1807',
          mood: 'fierce',
          text: 'Seven years to the day after Marengo! General Bennigsen traps his own Russian army in a river bend with only the narrow Friedland bridges behind him. "Today is a lucky day," you whisper, sighting through your spyglass.',
          choices: [
            {
              label: 'Advance Senarmont’s guns to point-blank canister range and ride with Ney’s spearhead!',
              hint: '+1 Tactics, +1 Martial, +8 Bonus Ammo',
              effects: { heroXp: 40, stat: { tactics: 1, martial: 1 }, extraAmmo: 8, marshalLoyalty: { ney: 8 } }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Pin the Prussian-Russian army against the Alle River! Ride beside Ney’s storm columns and Poniatowski’s Polish Lancers, target enemy ranks with [Q] Aim the Battery, and seize the Friedland town bridges!',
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
      victoryText: 'You shatter the Coalition into the swollen Alle! On a silk-draped raft mid-river at Tilsit, Tsar Alexander embraces you as co-ruler of Europe. Yet behind the champagne, your empire has never had fewer true friends.',
      defeatText: 'Blücher’s relentless Black Hussars buy Bennigsen time to slip across the Friedland bridges.'
    },

    {
      id: 7,
      code: 'VII',
      year: '1808–1809',
      title: 'Blood on the Danube',
      subtitle: 'Death of Lannes, Divorce & The Thunder of Wagram',
      location: 'Vienna & Marchfeld Plain',
      napoleonRank: 'Emperor at the Crossroads (Age 40)',
      mounted: true,
      uniformStyle: 'emperor',
      mapCoords: { x: 635, y: 425 },
      mapId: 'wagram_1809',
      enemyFaction: 'austria',
      rivalGeneral: 'archduke_charles',
      unlockMarshal: 'massena',
      quote: '"Poor Lannes... in you, I lose the only man who never feared telling me the truth."',
      rewardGold: 1500,
      tentCompanion: {
        npc: 'lannes',
        name: 'Marshal Jean Lannes (Aspern-Essling Field Hospital)',
        prompt: 'Both legs shattered by an Austrian roundshot, your oldest friend Lannes lies dying in a candlelit Austrian house. He grips your coat weakly: "You are making a terrible mistake with these endless wars, Bonaparte... stop while you can. Please..."',
        replies: [
          {
            label: 'Hold him weeping in your arms—swear his courage will live forever in the Grande Armée',
            response: 'Lannes closes his eyes peacefully against your chest. Your generals look away as tears streak your cheeks.',
            effects: { heroXp: 55, stat: { charisma: 1, willpower: 1 }, morale: 6 }
          },
          {
            label: 'Kiss his brow in cold silence and swear to crush Archduke Charles into dust tomorrow',
            response: 'Grief turns into ruthless fury across the entire Danube front.',
            effects: { heroXp: 55, stat: { martial: 2 }, authority: 5 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Imperial Chancellery — 1809',
          mood: 'dark',
          text: 'Spain bleeds 300,000 soldiers in vicious guerrilla ambushes. Talleyrand schemes secretly with your enemies. Worse, you have no heir—and the hardest decision of your personal life arrives: must you divorce Joséphine, the woman you have loved for fourteen years, to marry an Austrian princess?',
          choices: [
            {
              label: 'Break both your hearts—divorce Joséphine to secure a dynastic Habsburg heir',
              hint: '+1 Willpower, +10 Authority, +600 Francs, -8 Coalition Threat, -15 Joséphine Bond',
              effects: { heroXp: 45, stat: { willpower: 1 }, authority: 10, gold: 600, coalitionThreat: -8, relationship: { josephine: -15 } }
            },
            {
              label: 'Refuse dynastic games—stand by Joséphine and rule solely by the sword and Meritocracy!',
              hint: '+2 Charisma, +10 Morale, Free Old Guard, +15 Joséphine Bond',
              effects: { heroXp: 45, stat: { charisma: 2 }, morale: 10, coalitionThreat: 10, authority: 6, freeUnit: 'fr_old_guard', relationship: { josephine: 15 } }
            }
          ]
        },
        {
          speaker: 'Lobau Island Crossing — July 5, 1809',
          mood: 'grim',
          text: 'Archduke Charles waits across the Russbach stream behind fortified batteries—having learned your tactics! You rally scarred Marshal Masséna (commanding from a carriage despite a shattered leg) and assemble a colossal 100-gun Grand Battery.',
          choices: [
            {
              label: 'Ride forward beneath flying shells to sight the 100-gun Grand Battery yourself!',
              hint: '+2 Tactics, Free Horse Artillery Battery, +10 Masséna Bond',
              effects: { heroXp: 40, stat: { tactics: 2 }, freeUnit: 'fr_horse_artillery', marshalLoyalty: { massena: 10 } }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Cross the Russbach stream and avenge Marshal Lannes! Use [Q] Aim the Battery continuously to shred Archduke Charles’s entrenched guns on the Wagram plateau while your Guard and Davout break his flanks!',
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
      victoryText: 'Cannon fire tears the Marchfeld into blood-soaked dust! Austria bows once more—yet you feel how heavy the crown has grown, and how cold the throne feels without Lannes.',
      defeatText: 'Archduke Charles holds the escarpment; your exhausted regiments retreat back across Lobau’s pontoon bridges.'
    },

    {
      id: 8,
      code: 'VIII',
      year: '1812',
      title: 'Into the Abyss',
      subtitle: 'Borodino, Burning Moscow & The Frozen Berezina',
      location: '70 Miles West of Moscow, Russia',
      napoleonRank: 'Emperor of the Grande Armée (Age 43)',
      mounted: true,
      uniformStyle: 'emperor',
      mapCoords: { x: 895, y: 230 },
      mapId: 'borodino_1812',
      enemyFaction: 'russia',
      rivalGeneral: 'kutuzov',
      unlockMarshal: 'poniatowski',
      unlockCodex: 'borodino_1812',
      quote: '"I see no Tsar’s peace here—only an empire of ashes and oncoming frost."',
      rewardGold: 1650,
      tentCompanion: {
        npc: 'murat',
        name: 'King Joachim Murat & Caulaincourt',
        prompt: 'You stare at the endless muddy road toward Moscow as cold September rain lashes your coat. Caulaincourt pleads with you to halt at Smolensk for winter; flamboyant Murat begs you to charge onward.',
        replies: [
          {
            label: '"One decisive battle settles everything! Ride on to Moscow—Poniatowski’s Poles lead with us!"',
            response: 'Murat laughs wildly; Caulaincourt bows his head in silent dread.',
            effects: { heroXp: 55, stat: { martial: 1, charisma: 1 }, freeUnit: 'fr_lancers', marshalLoyalty: { poniatowski: 12 } }
          },
          {
            label: '"Hold discipline, tighten wagon convoys, and safeguard winter coats for the infantry."',
            response: 'Your iron logistics preserve cohesion even as the Russian steppe turns white.',
            effects: { heroXp: 55, stat: { willpower: 2 }, gold: 400, morale: 5 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Dawn at Borodino — September 7, 1812',
          mood: 'tragic',
          text: 'Burning with fever and exhaustion after crossing half a continent with 600,000 men, you sit on a camp chair staring at the towering Raevsky Great Redoubt. Murat and Ney ride back mud-splattered: "Sire, send in the Old Guard! One final push breaks Russia forever!" Yet if the Guard bleeds here, 3,000 kilometers from Paris...',
          choices: [
            {
              label: 'Hold back the Old Guard as your sacred shield—rely on Davout, Ney, and your own leadership!',
              hint: '+2 Willpower, +5 Authority (Historical discipline)',
              effects: { heroXp: 50, stat: { willpower: 2 }, authority: 5 }
            },
            {
              label: 'Defy caution—order the Old Guard to march straight into the Raevsky Redoubt beside you!',
              hint: '+2 Martial, Free Old Guard Battalion, +10 Coalition Threat',
              effects: { heroXp: 50, stat: { martial: 2 }, freeUnit: 'fr_old_guard', morale: 6, coalitionThreat: 10 }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Fight through swirling snow at Borodino! Personally guard your artillery flanks against Cossack raids with your saber & pistol, and storm the Bagration Flèches and Raevsky Redoubt!',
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
      victoryText: 'You ride through the smoke of a corpse-choked Redoubt into golden Moscow—only to watch the empty city erupt in flames! Weeks later, walking leaning on a birch staff beside Ney through -30°C blizzards, you watch the proudest army in history freeze across the Berezina.',
      defeatText: 'Kutuzov’s stoic legions hold the Redoubt under blinding snow; you order the westward retreat before winter seals the roads.'
    },

    {
      id: 9,
      code: 'IX',
      year: '1813–1814',
      title: 'Battle of the Nations',
      subtitle: 'Leipzig, Encirclement & Farewell at Fontainebleau',
      location: 'Leipzig, Saxony',
      napoleonRank: 'Cornered Lion (Age 44)',
      mounted: true,
      uniformStyle: 'emperor',
      mapCoords: { x: 580, y: 315 },
      mapId: 'leipzig_1813',
      enemyFaction: 'prussia',
      rivalGeneral: 'blucher',
      quote: '"Soldiers of my Old Guard: I bid you farewell. For twenty years I have found you ever on the path of glory."',
      rewardGold: 1800,
      tentCompanion: {
        npc: 'poniatowski',
        name: 'Prince Józef Poniatowski',
        prompt: 'Outnumbered two-to-one around Leipzig, surrounded by Russia, Prussia, Austria, and Sweden, only your Polish allies stand unshaken beside you. You hand Poniatowski the Marshal’s Baton of France.',
        replies: [
          {
            label: '"Wear this baton as Marshal of France, Prince! Hold our southern flank until nightfall!"',
            response: 'Poniatowski bows deeply: "Sire, we Poles know how to die with honor."',
            effects: { heroXp: 60, stat: { charisma: 2 }, marshalLoyalty: { poniatowski: 20 }, freeUnit: 'fr_lancers' }
          },
          {
            label: '"Protect the Elster crossing at all costs—even a Lion must know when to leap clear!"',
            response: 'You secure the pontoon rear-guard approaches and rally every teenaged conscript to your stirrup.',
            effects: { heroXp: 60, stat: { tactics: 2 }, gold: 400, authority: 6 }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Probstheida Ruins — October 18, 1813',
          mood: 'desperate',
          text: 'Seven hundred Coalition cannons thunder around Leipzig. Even your Saxon regiments suddenly wheel around mid-battle and fire upon your own lines! Young French conscripts look up at you in panic through the smoke. You spur Marengo right into the crumbling walls of Probstheida.',
          choices: [
            {
              label: '"Stand beside your Emperor! Fire into their teeth and hold Probstheida!"',
              hint: '+2 Willpower, +1 Martial, +10 Army Morale',
              effects: { heroXp: 55, stat: { willpower: 2, martial: 1 }, morale: 10 }
            }
          ]
        }
      ],
      battleBriefing: 'ROLEPLAY MISSION: Fight desperate multi-front survival at Leipzig! Ride between Probstheida Strongpoint and the Elster Bridge, rally shaken teenagers with [R] "Vive l’Empereur!", and crush Blücher’s flanking waves at 45s!',
      midBattleEvent: {
        triggerSeconds: 45,
        title: 'Allied Combined Assault!',
        text: 'Blücher’s Prussians and Barclay’s Russians slam toward Probstheida from north and south!',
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
      victoryText: 'Against half a million foes you break the ring and fight all the way back to Champagne—yet when Paris falls and Ney tells you "The army will obey its generals," you swallow poison at Fontainebleau (only to survive), kiss your Old Guard’s golden Eagle goodbye, and sail for Elba.',
      defeatText: 'The Elster Bridge blows prematurely, drowning heroic Poniatowski! Forced back to Fontainebleau, you kiss the Old Guard Eagle farewell and sail into exile on Elba.'
    },

    {
      id: 10,
      code: 'X',
      year: '1815–1821',
      title: 'The Hundred Days & Waterloo',
      subtitle: 'Laffrey Meadow, Mont-Saint-Jean & St. Helena',
      location: 'Waterloo, Belgium',
      napoleonRank: 'The Returning Emperor (Age 45)',
      mounted: true,
      uniformStyle: 'emperor',
      mapCoords: { x: 420, y: 315 },
      mapId: 'waterloo_1815',
      enemyFaction: 'britain',
      rivalGeneral: 'wellington',
      unlockCodex: 'waterloo_st_helena',
      quote: '"Soldiers of the 5th! Recognize your Emperor! If any among you wishes to kill me—here I am!"',
      rewardGold: 2500,
      isFinalChapter: true,
      tentCompanion: {
        npc: 'ney',
        name: 'Marshal Ney (Night Before Waterloo)',
        prompt: 'Having wept in your arms and rejoined you during the Hundred Days, Ney sits gaunt by the Le Caillou fire as rain pounds the Belgian fields. "Wellington hides his redcoats behind Mont-Saint-Jean ridge, Sire—and Blücher is out there somewhere in the dark."',
        replies: [
          {
            label: '"Keep infantry close behind our cavalry, Ney! Do NOT charge Wellington’s squares unsupported!"',
            response: 'Ney nods solemnly. Tomorrow’s assault shall strike as one iron fist of guns, foot, and horse.',
            effects: { heroXp: 75, stat: { tactics: 2 }, marshalLoyalty: { ney: 12 }, authority: 6 }
          },
          {
            label: '"By evening we sleep in Brussels! Ride with me at dawn, Bravest of the Brave!"',
            response: 'Ney draws his saber over the hearth. One last throw of the iron dice!',
            effects: { heroXp: 75, stat: { martial: 2 }, morale: 8, marshalLoyalty: { ney: 12 } }
          }
        ]
      },
      narrativeBeats: [
        {
          speaker: 'Laffrey Meadow — March 7, 1815',
          mood: 'legendary',
          text: 'Escaping Elba with 1,000 Guardsmen, you confront the royalist 5th Line blocking the Alpine pass. Their captain screams "FIRE!" Muskets snap level at your chest. Alone, you step ahead of your men, unbutton your iconic grey greatcoat, and walk straight toward their bayonets...',
          choices: [
            {
              label: '"If there is one soldier among you who wishes to kill his Emperor—here I am!"',
              hint: '+2 Charisma, +1 Willpower, +10 Army Morale, Free Old Guard Battalion',
              effects: { heroXp: 65, stat: { charisma: 2, willpower: 1 }, morale: 10, freeUnit: 'fr_old_guard' }
            },
            {
              label: 'Walk coolly through their ranks, reclaim the Tricolor, and rally Heavy Cuirassiers to Paris',
              hint: '+2 Martial, +10 Authority, Free Heavy Cuirassiers',
              effects: { heroXp: 65, stat: { martial: 2 }, authority: 10, freeUnit: 'fr_cuirassiers' }
            }
          ]
        },
        {
          speaker: 'Belle-Alliance Ridge — June 18, 1815',
          mood: 'fateful',
          text: 'Rain turns Waterloo into red clay mud. Across the valley waits Arthur Wellesley, Duke of Wellington—disciplined, ice-cold, hiding his redcoats behind the Mont-Saint-Jean crest. Every hour counts before Blücher arrives from Wavre.',
          choices: [
            {
              label: 'Mount Marengo, lift your spyglass, and personally lead the Grand Battery & Imperial Guard!',
              hint: '+1 Tactics, +1 Martial, +15% Attack Morale Surge',
              effects: { heroXp: 60, stat: { tactics: 1, martial: 1 }, morale: 6 }
            }
          ]
        }
      ],
      battleBriefing: 'FINAL ROLEPLAY CLIMAX: Fight directly alongside your Old Guard at Waterloo! Break Wellington’s squares at La Haye Sainte and Mont-Saint-Jean with [Q] Artillery Salvos before committing infantry and cavalry—AND prepare to duel Blücher’s Prussians when they storm onto your flank at 50s! Win here to forge an Alternate History!',
      midBattleEvent: {
        triggerSeconds: 50,
        title: 'Blücher’s Prussians Emerge from the Woods!',
        text: '"Vorwärts, Kinder!" Marshal Blücher rides onto your eastern flank to rescue Wellington!',
        spawns: [
          { type: 'pr_musketeers', name: 'Bülow’s IV Prussian Corps', x: 1620, y: 180 },
          { type: 'pr_black_hussars', name: 'Prussian Pursuit Hussars', x: 1550, y: 140 }
        ]
      },
      playerRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon I (Marengo)', marshalId: 'napoleon' },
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
      victoryText: 'ALTERNATE HISTORY TRIUMPH! Riding sword-in-hand beside the Old Guard, you shatter Maitland’s Guards and drive Wellington off Mont-Saint-Jean before Blücher closes the trap! Your Golden Eagle gleams victorious over Waterloo—rewriting European destiny!',
      defeatText: 'HISTORICAL EPILOGUE — As Blücher sweeps your flank and Maitland’s Guards rise from the rye, "La Garde recule!" echoes across the mud. Exiled to storm-lashed St. Helena until May 5, 1821, you look out across the Atlantic dictating your legend—knowing the Code Napoléon and your name will outlive every king.'
    }
  ];

  NG.CAMPAIGN_CHAPTERS = CAMPAIGN_CHAPTERS;
})(window);
