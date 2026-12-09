(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const MONTE_CRISTO_CHAPTERS = [
    {
      id: 101,
      code: 'MC-I',
      year: 'February 1815',
      title: 'The Betrayal of the Pharaon',
      subtitle: 'Elba’s Secret Letter & Arrest in Marseille',
      location: 'Marseille Harbor & Elba',
      mapCoords: { x: 408, y: 522 },
      heroName: 'Edmond Dantès (First Mate)',
      uniformStyle: 'montecristo',
      mounted: true,
      mapId: 'chateau_dif_1815',
      enemyFaction: 'britain',
      rivalGeneral: 'villefort',
      quote: '"Wait and hope." — Alexandre Dumas',
      rewardGold: 900,
      narrativeBeats: [
        {
          speaker: 'Island of Elba — Secret Audience with Napoleon (1815)',
          mood: 'dramatic',
          text: 'You are nineteen-year-old Edmond Dantès, newly named Captain of the Pharaon and betrothed to the radiant Mercédès. Honoring your dying captain’s final wish, you step ashore on Elba. In a lantern-lit garden, Napoleon Bonaparte hands you a sealed letter for Paris: "Deliver this in secret, sailor—Europe will remember." Yet back in Marseille, jealous Fernand Mondego, Danglars, and Deputy Prosecutor Villefort plot to frame you as a Bonapartist traitor at your own wedding feast!',
          choices: [
            {
              label: 'Hide Napoleon’s letter inside your coat and draw steel when royalist dragoons burst in!',
              hint: '+2 Martial, +35 Hero XP, Immediate Hero Battle',
              effects: { heroXp: 35, stat: { martial: 2 } }
            },
            {
              label: 'Study Villefort’s treacherous eyes carefully before breaking through the harbor guards',
              hint: '+2 Tactics, +35 Hero XP, Sharp Aim Bonus',
              effects: { heroXp: 35, stat: { tactics: 2 } }
            }
          ]
        }
      ],
      battleBriefing: '1-ON-1 ESCAPE & FIGHT: Fight through Marseille’s royalist ambush as Edmond Dantès! Use all 6 unlocked weapons ([1] Saber, [2] Twin Pistols, [3] Musket, [4] Sniper, [5] Scimitar, [6] Grenades) and duel Villefort’s Captain!',
      isDuelFocus: true,
      playerRoster: [
        { type: 'commander_napoleon', name: 'Edmond Dantès', marshalId: 'napoleon' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Capt. of the Royal Dragoons', bossHp: 750 },
        { type: 'gb_redcoats', name: 'Marseille Harbor Watch' },
        { type: 'gb_95th_rifles', name: 'Villefort’s Agents' }
      ],
      victoryText: 'Even as you cut down the vanguard on the pier, overwhelming royalist reinforcements drag you in chains aboard a dark skiff bound for the island fortress of Château d’If—while Napoleon escapes Elba toward Waterloo!',
      defeatText: 'Beaten senseless in the harbor square, you wake in chains bound across moonlit waves toward Château d’If.'
    },

    {
      id: 102,
      code: 'MC-II',
      year: '1815–1829',
      title: 'Prisoner of Château d’If',
      subtitle: 'Fourteen Years, Abbé Faria & The Escape',
      location: 'Château d’If Fortress Island',
      mapCoords: { x: 422, y: 546 },
      heroName: 'Edmond Dantès (The Escapee)',
      uniformStyle: 'montecristo',
      mounted: true,
      mapId: 'chateau_dif_1815',
      enemyFaction: 'austria',
      rivalGeneral: 'mulgrave',
      quote: '"Here is your final lesson, Edmond: the sword is geometry, and patience is vengeance." — Abbé Faria',
      rewardGold: 1400,
      narrativeBeats: [
        {
          speaker: 'Dungeon Cell 34 — Year Fourteen',
          mood: 'grim',
          text: 'For fourteen years you rot beneath sea-lashed stone—until a scraping spoon breaks through your dungeon wall. Mad scholar Abbé Faria becomes your teacher in fencing, chemistry, history, and reveals a map to the fabulous Spada Treasure hidden on the Isle of Montecristo. When Faria dies in the night, you sew yourself inside his canvas burial sack. Guards hurl you off the cliff into black Mediterranean waves—you slash free, climb the sea rocks, and face the fortress garrison!',
          choices: [
            {
              label: 'Wield Faria’s master sword technique—parry [Right-Click] and strike with surgical fury!',
              hint: '+2 Martial, +2 Willpower, +50 Hero XP',
              effects: { heroXp: 50, stat: { martial: 2, willpower: 2 } }
            },
            {
              label: 'Arm yourself with black-powder pistols & grenades from the sea bastion armory!',
              hint: '+2 Tactics, +2 Charisma, +50 Hero XP',
              effects: { heroXp: 50, stat: { tactics: 2, charisma: 2 } }
            }
          ]
        }
      ],
      battleBriefing: 'FORTRESS ESCAPE DUEL: Fight your way across the moonlit ramparts of Château d’If! Defeat the Fortress Governor in 1-on-1 combat while your smugglers clash with the garrison!',
      isDuelFocus: true,
      playerRoster: [
        { type: 'commander_napoleon', name: 'Edmond Dantès', marshalId: 'napoleon' },
        { type: 'fr_voltigeurs', name: 'Jacopo’s Corsican Smugglers' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Governor of Château d’If', bossHp: 900 },
        { type: 'au_whitecoats', name: 'Fortress Bastion Guard' },
        { type: 'au_hungarian_grenadiers', name: 'If Island Elite' }
      ],
      victoryText: 'You cut down the ruthless Governor beside the lighthouse and swim to Jacopo’s smuggling schooner. Weeks later, digging beneath Montecristo’s cliffs, golden chests of jewels gleam beneath your torch: Edmond Dantès is dead—long live the Count of Monte Cristo!',
      defeatText: 'You dive back into the raging surf and escape aboard Jacopo’s smuggling boat—vowing vengeance upon every conspirator.'
    },

    {
      id: 103,
      code: 'MC-III',
      year: '1838',
      title: 'The Count’s Reckoning',
      subtitle: '1-on-1 Duel Against Count de Morcerf (Fernand Mondego)',
      location: 'Isle of Montecristo & Paris',
      mapCoords: { x: 375, y: 392 },
      heroName: 'The Count of Monte Cristo',
      uniformStyle: 'montecristo',
      mounted: true,
      mapId: 'montecristo_duel',
      enemyFaction: 'ottoman',
      rivalGeneral: 'murad_bey',
      quote: '"I do not fight for gold, Mondego. I am the hand of Providence."',
      rewardGold: 2200,
      narrativeBeats: [
        {
          speaker: 'Palais des Champs-Élysées — Dawn Duel',
          mood: 'legendary',
          text: 'Nine years after escaping Château d’If, your gold and brilliance have shattered Danglars’s fortune and unmasked Villefort’s crimes. Now only one man remains: General Fernand Mondego, who stole your Mercédès, framed you to Napoleon’s foes, and betrayed Janina for blood-money. Stripped of honor before Paris, Mondego challenges you to a duel to the death at sunrise.',
          choices: [
            {
              label: 'Accept his challenge 1-on-1 on horseback with Damascus Scimitar & Twin Pistols!',
              hint: '+2 Martial, +2 Tactics, +60 Hero XP',
              effects: { heroXp: 60, stat: { martial: 2, tactics: 2 } }
            }
          ]
        }
      ],
      battleBriefing: 'PURE 1-ON-1 DUEL: Just YOU and Fernand Mondego face to face at sunrise! No armies—pure sword parries, mounted dodges, and pistol sharpshooting!',
      isPureDuel: true,
      playerRoster: [
        { type: 'commander_napoleon', name: 'Count of Monte Cristo', marshalId: 'napoleon' }
      ],
      enemyRoster: [
        { type: 'commander_coalition', name: 'Fernand Mondego (Morcerf)', bossHp: 1080 }
      ],
      victoryText: 'Mondego’s blade shatters against your Damascus steel! As he falls defeated, Mercédès watches in tears from the pines—knowing justice has finally been done.',
      defeatText: 'Mondego’s desperate lunge wounds you, yet his exposed treason still ruins his house forever.'
    },

    {
      id: 104,
      code: 'MC-IV',
      year: 'Alternate History • 1815',
      title: 'Dantès vs. Napoleon Bonaparte',
      subtitle: 'The Ultimate 1-on-1 Clash of Legends',
      location: 'Montecristo Cliffs & Elba Crossroads',
      mapCoords: { x: 485, y: 515 },
      heroName: 'Count of Monte Cristo',
      uniformStyle: 'montecristo',
      mounted: true,
      mapId: 'montecristo_duel',
      enemyFaction: 'france',
      rivalGeneral: 'napoleon',
      quote: '"You gave me the letter that stole fourteen years of my life, Emperor. Draw your saber!"',
      rewardGold: 3000,
      isFinalChapter: true,
      narrativeBeats: [
        {
          speaker: 'Cliffside Road — Face to Face with Emperor Napoleon',
          mood: 'epic',
          text: 'Across the mist of history, the Count of Monte Cristo stands astride a black Arabian stallion facing Emperor Napoleon Bonaparte himself! It was Napoleon’s Elba letter that cost Dantès fourteen years in stone—yet Napoleon too was betrayed by Marshals and exiled to rock. You raise your saber and pistols across the canyon wind.',
          choices: [
            {
              label: '"En garde, Emperor! Only one legend leaves this cliff standing!" (1-on-1 Boss Duel vs Napoleon)',
              hint: 'Ultimate 1-on-1 Master Duel against Napoleon Bonaparte!',
              effects: { heroXp: 100, stat: { martial: 2, tactics: 2 } }
            }
          ]
        }
      ],
      battleBriefing: 'ULTIMATE 1-ON-1 BOSS DUEL: Fight Napoleon Bonaparte directly—one on one! Napoleon rides white stallion Marengo and fights with saber & pistol. Use parries, gallop dodges, grenades, rifles, and all 6 weapons to defeat the Emperor!',
      isPureDuel: true,
      playerRoster: [
        { type: 'commander_napoleon', name: 'Count of Monte Cristo', marshalId: 'napoleon' }
      ],
      enemyRoster: [
        { type: 'commander_napoleon', name: 'Emperor Napoleon Bonaparte', bossHp: 1350, uniformStyle: 'emperor', isBonaparte: true }
      ],
      victoryText: 'Steel rings across the Mediterranean cliffs! You unhorse the greatest conqueror of Europe in an unforgettable 1-on-1 duel—helping him back up in mutual respect before sailing toward new horizons with Haydée: "All human wisdom is contained in two words: Wait and Hope."',
      defeatText: 'Napoleon’s lightning cavalry saber overwhelms even Monte Cristo’s cunning! The Emperor salutes your unmatched skill before riding northward toward destiny.'
    }
  ];

  NG.MONTE_CRISTO_CHAPTERS = MONTE_CRISTO_CHAPTERS;
})(window);
