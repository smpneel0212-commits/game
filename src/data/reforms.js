(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  const REFORMS = [
    // Branch 1: Grande Armée Doctrine
    {
      id: 'corps_system',
      branch: 'Grande Armée Doctrine',
      name: "Corps d'Armée System",
      cost: 350,
      minAuthority: 0,
      desc: 'Each corps combines infantry, cavalry, and guns to march separately and strike together.',
      effectText: '+10% Speed for all player units on the battlefield.',
      effects: { speedMult: 1.10 }
    },
    {
      id: 'ordre_mixte',
      branch: 'Grande Armée Doctrine',
      name: 'L’Ordre Mixte',
      cost: 450,
      minAuthority: 35,
      requires: 'corps_system',
      desc: 'Blend deployed Line firepower with supporting Attack Columns to break stubborn centers.',
      effectText: '+12% Infantry Volley Firepower & +10% Melee Attack.',
      effects: { infantryFireMult: 1.12, infantryMeleeMult: 1.10 }
    },
    {
      id: 'imperial_guard',
      branch: 'Grande Armée Doctrine',
      name: 'La Garde Impériale',
      cost: 650,
      minAuthority: 55,
      requires: 'ordre_mixte',
      desc: 'Establish the Old and Young Guard as the supreme battlefield reserve.',
      effectText: 'Unlocks Old Guard recruitment & +8 Base Morale across army.',
      effects: { moraleFlat: 8, unlockOldGuard: true }
    },
    {
      id: 'living_off_land',
      branch: 'Grande Armée Doctrine',
      name: 'Rapid Forced March',
      cost: 400,
      minAuthority: 25,
      desc: 'Outpace lumbering supply trains by foraging rapidly along march routes.',
      effectText: '+20% Stamina regeneration & +180 Francs after every victory.',
      effects: { staminaRegenMult: 1.2, victoryGoldBonus: 180 }
    },
    {
      id: 'shock_cavalry_school',
      branch: 'Grande Armée Doctrine',
      name: 'Reserve Cavalry Corps',
      cost: 520,
      minAuthority: 45,
      requires: 'living_off_land',
      desc: 'Mass Cuirassiers and Lancers under Murat to shatter battered centers.',
      effectText: '+18% Cavalry Charge Bonus & +10% Cavalry HP.',
      effects: { cavalryChargeMult: 1.18, cavalryHpMult: 1.10 }
    },

    // Branch 2: Artillery & Engineering
    {
      id: 'gribeauval_reform',
      branch: 'Artillery & Logistics',
      name: 'Gribeauval & Year XI Guns',
      cost: 380,
      minAuthority: 0,
      desc: 'Standardized carriages, lighter barrels, and superior gunpowder charges.',
      effectText: '+14% Artillery Damage & -12% Reload Time.',
      effects: { artilleryDamageMult: 1.14, artilleryReloadMult: 0.88 }
    },
    {
      id: 'grand_battery',
      branch: 'Artillery & Logistics',
      name: 'Grand Battery Doctrine',
      cost: 560,
      minAuthority: 50,
      requires: 'gribeauval_reform',
      desc: 'Mass dozens of cannons hub-to-hub to blast holes directly into the enemy line.',
      effectText: '+12% Artillery Accuracy & +6 Max Ammunition per battery.',
      effects: { artilleryAccuracyBonus: 0.12, artilleryAmmoBonus: 6 }
    },
    {
      id: 'sapeurs_bridge',
      branch: 'Artillery & Logistics',
      name: 'Pontonnier Engineering Corps',
      cost: 420,
      minAuthority: 30,
      desc: 'Expert bridge-builders and field engineers trained to cross rivers under fire.',
      effectText: '+35% Speed crossing rivers/fords & +15% Cover defense.',
      effects: { fordSpeedMult: 1.35, coverBonus: 0.15 }
    },
    {
      id: 'mobile_caissons',
      branch: 'Artillery & Logistics',
      name: 'Wurst Munition Caissons',
      cost: 460,
      minAuthority: 40,
      requires: 'gribeauval_reform',
      desc: 'Fast horse-drawn ammunition wagons keeping front-line regiments supplied.',
      effectText: '+6 Ammunition for all Infantry & Skirmishers.',
      effects: { infantryAmmoBonus: 6 }
    },

    // Branch 3: Imperial Statecraft
    {
      id: 'code_napoleon',
      branch: 'Code Napoléon & Statecraft',
      name: 'Code Napoléon',
      cost: 400,
      minAuthority: 35,
      desc: 'Uniform civil law replacing feudal privilege with meritocracy and property rights.',
      effectText: '+10 Imperial Authority & +250 Francs Treasury per chapter.',
      effects: { chapterGoldBonus: 250, authorityGain: 10 }
    },
    {
      id: 'legion_honneur',
      branch: 'Code Napoléon & Statecraft',
      name: "Légion d'Honneur",
      cost: 440,
      minAuthority: 40,
      desc: 'Reward valor on the battlefield regardless of noble birth.',
      effectText: '+12% Marshal Aura radius & faster Marshal Loyalty recovery.',
      effects: { auraMult: 1.12, loyaltyBonus: 10 }
    },
    {
      id: 'lycees_polytechnique',
      branch: 'Code Napoléon & Statecraft',
      name: 'Imperial Lycées & École Polytechnique',
      cost: 480,
      minAuthority: 45,
      requires: 'code_napoleon',
      desc: 'Train elite engineers, artillery officers, and civil administrators.',
      effectText: '20% faster Marshal ability cooldowns.',
      effects: { abilityCooldownMult: 0.80 }
    },
    {
      id: 'bank_of_france',
      branch: 'Code Napoléon & Statecraft',
      name: 'Banque de France',
      cost: 500,
      minAuthority: 35,
      desc: 'Stabilize the Franc Germinal to finance grand European campaigns.',
      effectText: '-12% Recruitment & Reinforcement costs in War Council.',
      effects: { recruitDiscount: 0.12 }
    }
  ];

  NG.REFORMS = REFORMS;
})(window);
