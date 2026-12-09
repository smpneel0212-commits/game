(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  // ALL weapons are unlocked from the very beginning — zero locks!
  const WEAPONS = [
    {
      id: 'saber',
      key: '1',
      name: 'Imperial Saber',
      kind: 'melee',
      damage: 48,
      range: 102,
      cooldown: 0.52,
      arc: 1.35,
      fovZoom: 54,
      canParry: true,
      desc: 'Fast cavalry saber. Left-Click slashes in wide arcs (+45% damage at Gallop). Hold Right-Click to Parry incoming strikes for a 2.5x Counter!'
    },
    {
      id: 'dualpistol',
      key: '2',
      name: 'Twin Pistols',
      kind: 'gun',
      damage: 64,
      range: 340,
      cooldown: 0.42,
      magSize: 2,
      reloadTime: 1.75,
      projSpeed: 900,
      fovZoom: 43,
      desc: 'Dual officer flintlocks. Fires 2 rapid high-impact shots before quick reload. Hold Right-Click for Over-the-Shoulder Aim!'
    },
    {
      id: 'musket',
      key: '3',
      name: 'Charleville Musket',
      kind: 'gun',
      damage: 86,
      range: 480,
      cooldown: 1.55,
      magSize: 1,
      reloadTime: 1.55,
      projSpeed: 1040,
      fovZoom: 39,
      desc: 'Heavy .69-caliber smoothbore musket. Punches straight through heavy cuirassier armor and squares.'
    },
    {
      id: 'rifle',
      key: '4',
      name: 'Baker Sniper Rifle',
      kind: 'gun',
      damage: 112,
      range: 720,
      cooldown: 1.95,
      magSize: 1,
      reloadTime: 1.95,
      projSpeed: 1280,
      fovZoom: 31,
      desc: 'Precision rifled carbine with deep zoom scope on Right-Click Aim. Deals lethal critical damage to commanders.'
    },
    {
      id: 'scimitar',
      key: '5',
      name: 'Monte Cristo Scimitar',
      kind: 'melee',
      damage: 74,
      range: 115,
      cooldown: 0.78,
      arc: 1.65,
      fovZoom: 54,
      canParry: true,
      heavy: true,
      desc: 'Damascus curved greatsword. Huge sweeping cleave that staggers multiple foes, breaks squares, and parries blows.'
    },
    {
      id: 'grenade',
      key: '6',
      name: 'Siege Grenades',
      kind: 'explosive',
      damage: 135,
      range: 420,
      blastRadius: 115,
      cooldown: 2.35,
      magSize: 3,
      reloadTime: 2.4,
      projSpeed: 380,
      fovZoom: 46,
      desc: 'Cast-iron black powder grenades. Arc-throws explosive shells that erupt in 3D fireballs & blast waves!'
    }
  ];

  NG.WEAPONS = WEAPONS;
})(window);
