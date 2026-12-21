// 영웅 로스터: 기존 두 모델(lin형/bark형)을 바탕으로 체형, 장식, 색, 스킬 구성을 달리한 영웅들. 이름과 외형은 전부 자체 제작.
(function () {
  const ACC = {
    horns: (g, c) => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), c); m.position.set(s * 0.18, 0.35, 0); m.rotation.z = -s * 0.5; g.add(m); } },
    antlers: (g, c) => { for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 6), c); a.position.set(s * 0.2, 0.5, 0); a.rotation.z = -s * 0.35; g.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 6), c); b.position.set(s * 0.33, 0.62, 0); b.rotation.z = -s * 1.0; g.add(b); } },
    crest: (g, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.5), c); m.position.set(0, 0.35, 0.05); g.add(m); },
    halo: (g, c) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 24), c); m.position.set(0, 0.62, 0); m.rotation.x = Math.PI / 2; g.add(m); },
    antenna: (g, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), c); m.position.set(0.12, 0.55, 0); g.add(m); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), c); b.position.set(0.12, 0.88, 0); g.add(b); },
    wings: (g, c, root) => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), c); m.position.set(s * 0.65, 0.2, 0.3); m.rotation.z = s * 0.45; root.add(m); } },
    pack: (g, c, root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.28), c); m.position.set(0, 0, 0.0); root.add(m); },
    spikes: (g, c, root) => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 8), c); m.position.set(s * 0.55, 0.15, 0); m.rotation.z = -s * 0.9; root.add(m); } },
    tail: (g, c, root) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8), c); m.position.set(0, -0.3, 0.45); m.rotation.x = 1.9; root.add(m); },
    ears: (g, c) => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), c); m.scale.set(0.6, 1.2, 0.4); m.position.set(s * 0.26, 0.28, 0); g.add(m); } },
  };
  // [id, 이름, 칭호, 역할, 기반, 색, 스케일, 장식, 색상회전, 한 줄 설명, 스킬 ids, 스킬 이름 4개]
  const R = [
    ['vesper', 'VESPER', 'Night Watch', 'Marksman', 'lin', 0x9b7bff, 0.96, ['ears', 'wings'], 250, 'An owl sniper who blinds the lane before every shot.', 'smoke,netTrap,grapple,pierce', ['Dusk Veil', 'Talon Snare', 'Silent Glide', 'Eclipse Shot']],
    ['kite', 'KITE', 'Wind Hawk', 'Marksman', 'lin', 0x5ee0c0, 1.0, ['crest', 'wings'], 150, 'A hawk that climbs floors fast and strikes from above.', 'netTrap,smoke,grapple,pierce', ['Gale Net', 'Cloud Burst', 'Updraft', 'Sky Pierce']],
    ['zeph', 'ZEPH', 'Drone Unit', 'Marksman', 'lin', 0x7df0ff, 0.9, ['antenna', 'halo'], 190, 'A hovering robot sniper with a rotating targeting ring.', 'smoke,smoke,grapple,pierce', ['Flare', 'Chaff Cloud', 'Thruster Hook', 'Rail Beam']],
    ['nova', 'NOVA', 'Star Lynx', 'Marksman', 'lin', 0xffe070, 1.0, ['ears', 'tail'], 40, 'A lynx that sets glowing traps and never misses a hunt.', 'netTrap,netTrap,grapple,pierce', ['Star Snare', 'Lure Spark', 'Pounce Line', 'Comet Round']],
    ['talon', 'TALON', 'Eagle Lancer', 'Marksman', 'lin', 0xff9d5c, 1.04, ['horns', 'wings'], 20, 'An eagle lancer with long-range piercing strikes.', 'smoke,netTrap,grapple,pierce', ['Ash Cloud', 'Barbed Net', 'Dive Hook', 'Lance Storm']],
    ['rivet', 'RIVET', 'Bolt Gunner', 'Marksman', 'lin', 0xc8d0e0, 1.0, ['antenna', 'pack'], 210, 'A clockwork gunner that pins enemies with bolt nets.', 'netTrap,smoke,grapple,pierce', ['Bolt Net', 'Steam Puff', 'Cable Hook', 'Rivet Rain']],
    ['mist', 'MIST', 'Heron of Fog', 'Marksman', 'lin', 0x9fd0ff, 1.08, ['crest', 'tail'], 205, 'A tall heron that hides in fog and picks off careless foes.', 'smoke,smoke,grapple,pierce', ['Fog Bank', 'Cold Breath', 'Reed Hook', 'Needle Beam']],
    ['echo', 'ECHO', 'Cave Bat', 'Marksman', 'lin', 0xb06bff, 0.92, ['ears', 'wings'], 280, 'A bat that fights in the dark and shrieks through smoke.', 'smoke,netTrap,grapple,pierce', ['Shriek Veil', 'Web Snare', 'Swoop', 'Sonic Lance']],
    ['spark', 'SPARK', 'Static Weasel', 'Marksman', 'lin', 0xfff04a, 0.88, ['ears', 'tail'], 60, 'A tiny weasel that is hard to hit and harder to catch.', 'netTrap,smoke,grapple,pierce', ['Shock Net', 'Static Puff', 'Zip Line', 'Bolt Burst']],
    ['quill', 'QUILL', 'Thorn Boar', 'Marksman', 'lin', 0x8fd06a, 1.0, ['spikes', 'tail'], 100, 'A porcupine that bristles with needle traps.', 'netTrap,netTrap,grapple,pierce', ['Thorn Trap', 'Needle Bed', 'Root Hook', 'Quill Volley']],
    ['flint', 'FLINT', 'Scrap Bandit', 'Marksman', 'lin', 0xd0a070, 0.94, ['antenna', 'tail'], 30, 'A raccoon scrapper who steals sight with smoke.', 'smoke,netTrap,grapple,pierce', ['Soot Bomb', 'Scrap Net', 'Chain Hook', 'Slag Shot']],
    ['orbit', 'ORBIT', 'Satellite Mk2', 'Marksman', 'lin', 0x6ab8ff, 1.0, ['halo', 'antenna'], 215, 'A robot that bounces signals between floors.', 'smoke,netTrap,grapple,pierce', ['Signal Flare', 'Ion Net', 'Relay Hook', 'Orbital Lance']],
    ['grit', 'GRIT', 'Tusked Charger', 'Tank', 'bark', 0xd08a50, 1.3, ['horns', 'spikes'], 15, 'A boar that bulldozes through the front line.', 'wall,cone,dash,floorBreak', ['Tusk Guard', 'Gore Swing', 'Bull Rush', 'Quake Stomp']],
    ['moss', 'MOSS', 'Shell Elder', 'Tank', 'bark', 0x6fbf7a, 1.1, ['crest', 'pack'], 110, 'A tortoise elder who walls the lane and outlasts everyone.', 'wall,wall,dash,floorBreak', ['Shell Wall', 'Mossy Bulwark', 'Slow Roll', 'Tectonic Slam']],
    ['anvil', 'ANVIL', 'Forge Unit', 'Tank', 'bark', 0xb0b8c8, 1.35, ['antenna', 'pack'], 200, 'A forge robot that hammers the floor flat.', 'wall,cone,dash,floorBreak', ['Plate Shield', 'Forge Strike', 'Piston Dash', 'Anvil Drop']],
    ['tusk', 'TUSK', 'Mammoth Guard', 'Tank', 'bark', 0xe0d0a0, 1.3, ['horns', 'ears'], 35, 'A mammoth whose swing sends everyone flying.', 'cone,wall,dash,floorBreak', ['Trunk Swing', 'Ivory Wall', 'Stampede', 'Ice Quake']],
    ['horn', 'HORN', 'Rhino Breaker', 'Tank', 'bark', 0xa0a8b8, 1.3, ['horns', 'spikes'], 220, 'A rhino that charges through walls of steel.', 'wall,cone,dash,floorBreak', ['Hide Plate', 'Horn Sweep', 'Ram Charge', 'Fault Line']],
    ['bulwark', 'BULWARK', 'Siege Unit', 'Tank', 'bark', 0x80a0ff, 1.15, ['antenna', 'spikes'], 225, 'A siege robot built to hold the tower line.', 'wall,wall,dash,floorBreak', ['Barricade', 'Shield Array', 'Tread Rush', 'Siege Crash']],
    ['claw', 'CLAW', 'Burrow Badger', 'Tank', 'bark', 0x909090, 1.3, ['ears', 'tail'], 0, 'A badger that digs in and tears the floor open.', 'cone,wall,dash,floorBreak', ['Rake', 'Dirt Wall', 'Burrow Dash', 'Sinkhole']],
    ['plate', 'PLATE', 'Armored Roller', 'Tank', 'bark', 0xd0c090, 1.0, ['spikes', 'pack'], 45, 'An armadillo that rolls through the enemy line.', 'wall,cone,dash,floorBreak', ['Scale Wall', 'Tail Bash', 'Roll Out', 'Boulder Drop']],
    ['maul', 'MAUL', 'Canopy Ape', 'Tank', 'bark', 0x7fa070, 1.3, ['ears', 'crest'], 95, 'A gorilla that slams anything near with both fists.', 'cone,cone,dash,floorBreak', ['Chest Slam', 'Double Fist', 'Vine Leap', 'Jungle Quake']],
    ['kiln', 'KILN', 'Magma Newt', 'Tank', 'bark', 0xff6a3a, 1.0, ['crest', 'tail'], 350, 'A salamander wrapped in furnace heat.', 'wall,cone,dash,floorBreak', ['Cinder Wall', 'Scorch Swing', 'Lava Slide', 'Eruption']],
    ['fjord', 'FJORD', 'Ice Walrus', 'Tank', 'bark', 0x9fe0ff, 1.15, ['horns', 'pack'], 190, 'A walrus that freezes the ground under foes.', 'wall,cone,dash,floorBreak', ['Floe Wall', 'Tusk Chop', 'Glacier Slide', 'Whiteout']],
    ['fang', 'FANG', 'Moon Stalker', 'Marksman', 'lin', 0x9fb0d0, 1, [], 0, 'A pale wolf that tracks prey across floors.', 'smoke,netTrap,grapple,pierce', ['Moon Mist', 'Snap Trap', 'Wall Leap', 'Howl Shot']],
    ['whisk', 'WHISK', 'Rooftop Cat', 'Marksman', 'lin', 0xe0a060, 1, [], 0, 'A nimble cat that strikes from rooftops.', 'netTrap,smoke,grapple,pierce', ['Yarn Snare', 'Hiss Cloud', 'Cat Hook', 'Nine Lives']],
    ['lily', 'LILY', 'Pond Sniper', 'Marksman', 'lin', 0x5ab060, 1, [], 0, 'A frog sniper that hops between floors.', 'smoke,netTrap,grapple,pierce', ['Mud Puff', 'Lily Net', 'Tongue Hook', 'Croak Beam']],
    ['pingu', 'PINGU', 'Ice Scout', 'Marksman', 'lin', 0x9fe0ff, 1, [], 0, 'A penguin scout that slides into position.', 'smoke,smoke,grapple,pierce', ['Snow Puff', 'Frost Mist', 'Slide Hook', 'Icicle Lance']],
    ['polly', 'POLLY', 'Parrot Pirate', 'Marksman', 'lin', 0x40a060, 1, [], 0, 'A parrot with a loud shot and louder opinions.', 'netTrap,smoke,grapple,pierce', ['Rope Trap', 'Feather Burst', 'Mast Hook', 'Broadside']],
    ['elk', 'ELK', 'Forest Warden', 'Marksman', 'lin', 0xb08a5a, 1.3, [], 0, 'A tall deer that fells foes from afar.', 'netTrap,netTrap,grapple,pierce', ['Root Snare', 'Antler Trap', 'Branch Hook', "Hunter's Arrow"]],
    ['saucy', 'SAUCY', 'Saucer Unit', 'Marksman', 'lin', 0xa0b0d0, 1, [], 0, 'A hovering saucer robot with a tractor beam.', 'smoke,netTrap,grapple,pierce', ['Gas Pod', 'Tractor Net', 'Beam Hook', 'Death Ray']],
    ['moth', 'MOTH', 'Lamp Moth', 'Marksman', 'lin', 0xc8b8e0, 1, [], 0, 'A moth drawn to light, and to enemies.', 'smoke,smoke,grapple,pierce', ['Dust Cloud', 'Glow Veil', 'Flutter Hook', 'Lantern Beam']],
    ['brine', 'BRINE', 'Reef Hunter', 'Marksman', 'lin', 0x2a5a8a, 1, [], 0, 'A shark sniper from the lower floors.', 'netTrap,smoke,grapple,pierce', ['Kelp Net', 'Ink Cloud', 'Current Hook', 'Torpedo']],
    ['cinder', 'CINDER', 'Ember Fox', 'Marksman', 'lin', 0xe06a2a, 1, [], 0, 'A fiery fox that leaves embers behind.', 'smoke,netTrap,grapple,pierce', ['Ash Veil', 'Ember Snare', 'Flame Hook', 'Cinder Shot']],
    ['sable', 'SABLE', 'Shadow Cat', 'Marksman', 'lin', 0x2a2a38, 1.3, [], 0, 'A black cat that vanishes in smoke.', 'smoke,netTrap,grapple,pierce', ['Shade Cloud', 'Dark Net', 'Ledge Hook', 'Night Shot']],
    ['croc', 'CROC', 'Swamp Tyrant', 'Tank', 'bark', 0x4a8a50, 1.3, [], 0, 'A crocodile that drags foes into the mire.', 'wall,cone,dash,floorBreak', ['Reed Wall', 'Death Roll', 'Lunge', 'Mire Slam']],
    ['hound', 'HOUND', 'Iron Guard Dog', 'Tank', 'bark', 0xb08a60, 1, [], 0, 'A loyal guard dog built like a siege hammer.', 'cone,wall,dash,floorBreak', ['Bark Strike', 'Kennel Wall', 'Fetch Dash', 'Howl Slam']],
    ['bambo', 'BAMBO', 'Bamboo Brawler', 'Tank', 'bark', 0xf0f0f0, 1, [], 0, 'A panda who is calm until the hammer swings.', 'wall,cone,dash,floorBreak', ['Bamboo Wall', 'Belly Bump', 'Roll Out', 'Mountain Fall']],
    ['reef', 'REEF', 'Deep Brute', 'Tank', 'bark', 0x5a7a9a, 1, [], 0, 'A shark brute that fights above the waterline.', 'cone,wall,dash,floorBreak', ['Fin Slash', 'Coral Wall', 'Torrent Rush', 'Tidal Slam']],
    ['ram', 'RAM', 'Cliff Charger', 'Tank', 'bark', 0xe0d8c8, 1.3, [], 0, 'A ram that bashes through anything.', 'wall,cone,dash,floorBreak', ['Wool Guard', 'Horn Bash', 'Cliff Charge', 'Rockfall']],
    ['lance', 'LANCE', 'Clockwork Knight', 'Tank', 'bark', 0xc8d0e0, 1, [], 0, 'A clockwork knight in perfect formation.', 'wall,cone,dash,floorBreak', ['Shield Rise', 'Lance Sweep', 'Gallop', 'Knight Fall']],
    ['titan', 'TITAN', 'Walker Mk1', 'Tank', 'bark', 0x6a7a8a, 1.35, [], 0, 'A heavy walker that crushes the front line.', 'wall,cone,dash,floorBreak', ['Armor Plating', 'Piston Punch', 'Boost Step', 'Siege Stomp']],
    ['wolfen', 'WOLFEN', 'Dire Hammerer', 'Tank', 'bark', 0x3a3a48, 1.3, [], 0, 'A dire wolf wielding a great hammer.', 'cone,wall,dash,floorBreak', ['Dire Swing', 'Fang Wall', 'Pounce', 'Lunar Slam']],
    ['pebble', 'PEBBLE', 'Stone Shell', 'Tank', 'bark', 0x7a7a8a, 1.35, [], 0, 'A small tortoise carrying a mountain.', 'wall,wall,dash,floorBreak', ['Stone Guard', 'Pebble Wall', 'Rolling Stone', 'Rockbreak']],
    ['rook', 'ROOK', 'Black Rook', 'Tank', 'bark', 0x4a4a58, 1.35, [], 0, 'A dark rook-shaped automaton.', 'wall,cone,dash,floorBreak', ['Tower Shield', 'Rook Strike', 'Castle Charge', 'Fortress Fall']],
    ['burr', 'BURR', 'Thorn Bruiser', 'Tank', 'bark', 0x8a6a40, 1, [], 0, 'A porcupine bruiser covered in spikes.', 'cone,wall,dash,floorBreak', ['Thorn Swing', 'Burr Wall', 'Spiked Roll', 'Needle Quake']],
    ['hopper', 'HOPPER', 'Marsh Leaper', 'Tank', 'bark', 0x4a90d0, 1, [], 0, 'A huge frog that leaps over walls.', 'wall,cone,dash,floorBreak', ['Slime Wall', 'Tongue Smash', 'Mega Leap', 'Lily Crash']],
    ['sol', 'SOL', 'Mane of the Spire', 'Tank', 'bark', 0xd09a40, 1, [], 0, 'A lion who leads from the front line.', 'cone,wall,dash,floorBreak', ['Mane Slash', 'Pride Wall', 'Charge of Kings', 'Golden Slam']],
    ['toro', 'TORO', 'Ring Bull', 'Tank', 'bark', 0x6a3a2a, 1.3, [], 0, 'A bull who turns every fight into a charge.', 'wall,cone,dash,floorBreak', ['Red Cape', 'Horn Hook', 'Stampede Run', 'Bullring Quake']],
    ['kodiak', 'KODIAK', 'Frost Bear', 'Tank', 'bark', 0x5a4030, 1.3, [], 0, 'A huge bear shielded by thick fur and a bigger shield.', 'wall,wall,dash,floorBreak', ['Fur Guard', 'Bear Wall', 'Lumber Rush', 'Den Collapse']],
    ['hop', 'HOP', 'Moon Rabbit', 'Marksman', 'lin', 0xf0e8e0, 1, [], 0, 'A rabbit who is never where you aimed.', 'netTrap,smoke,grapple,pierce', ['Carrot Snare', 'Fluff Cloud', 'Moon Leap', 'Lunar Round']],
    ['nip', 'NIP', 'Gear Mouse', 'Marksman', 'lin', 0xb0a090, 1, [], 0, 'A tiny mouse with a very large rifle.', 'netTrap,netTrap,grapple,pierce', ['Cheese Trap', 'Whisker Net', 'Cable Climb', 'Big Squeak']],
    ['gear', 'GEAR', 'Clockwork Gunner', 'Marksman', 'lin', 0xd0a050, 1, [], 0, 'A clockwork gunner with perfect timing.', 'smoke,netTrap,grapple,pierce', ['Steam Burst', 'Cog Net', 'Chain Hook', 'Tick Shot']],
    ['volt', 'VOLT', 'Spark Drone', 'Marksman', 'lin', 0x6ac0ff, 1, [], 0, 'A drone that crackles with static.', 'netTrap,smoke,grapple,pierce', ['Arc Net', 'Static Cloud', 'Zip Hook', 'Lightning Rail']],
    ['plow', 'PLOW', 'Field Walker', 'Tank', 'bark', 0x8a6a4a, 1, [], 0, 'A farm machine turned frontline fortress.', 'wall,cone,dash,floorBreak', ['Plank Wall', 'Harvest Swing', 'Furrow Rush', 'Earth Rend']],
    ['bastion', 'BASTION', 'Citadel Unit', 'Tank', 'bark', 0x7a8ad0, 1.35, [], 0, 'A floating citadel robot with a rotating turret.', 'wall,wall,dash,floorBreak', ['Rampart', 'Shield Ring', 'Hover Charge', 'Citadel Fall']],
    ['ember', 'EMBER', 'Cinder Hound', 'Marksman', 'lin', 0xd05a30, 1, [], 0, 'A hound whose shots leave burning trails.', 'smoke,netTrap,grapple,pierce', ['Smolder', 'Cinder Snare', 'Blaze Hook', 'Pyre Shot']],
    ['alpaca', 'ALPACA', 'Cloud Wool', 'Marksman', 'lin', 0xe8d8b8, 1, [], 0, 'An alpaca who spits farther than expected.', 'netTrap,smoke,grapple,pierce', ['Wool Snare', 'Fluff Screen', 'Hill Climb', 'Spit Shot']],
    ['stilt', 'STILT', 'Tall Watch', 'Marksman', 'lin', 0xe0b050, 1, [], 0, 'A giraffe who spots everything from above.', 'smoke,netTrap,grapple,pierce', ['Haze', 'Leaf Net', 'Neck Hook', 'Skyline Beam']],
    ['river', 'RIVER', 'Stream Otter', 'Marksman', 'lin', 0x7a5a40, 1, [], 0, 'A playful otter that slips through any gap.', 'netTrap,smoke,grapple,pierce', ['Reed Trap', 'Splash Cloud', 'Slip Hook', 'Pebble Shot']],
    ['musk', 'MUSK', 'Spray Scout', 'Marksman', 'lin', 0x2a2a30, 1, [], 0, 'A skunk best kept at a distance.', 'smoke,smoke,grapple,pierce', ['Stink Bomb', 'Noxious Haze', 'Tail Hook', 'Last Resort']],
    ['watch', 'WATCH', 'Burrow Sentry', 'Marksman', 'lin', 0xc8a070, 1, [], 0, 'A meerkat on permanent lookout.', 'netTrap,netTrap,grapple,pierce', ['Sand Trap', 'Hole Snare', 'Dig Out', 'Sentry Shot']],
    ['peek', 'PEEK', 'Periscope Unit', 'Marksman', 'lin', 0x8a9ab0, 1, [], 0, 'A periscope robot that sees over walls.', 'smoke,netTrap,grapple,pierce', ['Lens Flash', 'Cable Net', 'Mast Hook', 'Scope Beam']],
    ['lumber', 'LUMBER', 'Slow Giant', 'Tank', 'bark', 0x8a7a60, 1, [], 0, 'A sloth who moves slowly and hits hard.', 'cone,wall,dash,floorBreak', ['Branch Swing', 'Bark Wall', 'Slow Roll', 'Canopy Crash']],
    ['scarab', 'SCARAB', 'Shell Warden', 'Tank', 'bark', 0x2a6a5a, 1, [], 0, 'A beetle protected by an emerald shell.', 'wall,cone,dash,floorBreak', ['Shell Wall', 'Horn Toss', 'Dung Roll', 'Scarab Quake']],
    ['pinch', 'PINCH', 'Tide Crusher', 'Tank', 'bark', 0xd04a3a, 1, [], 0, 'A crab whose claws crack stone.', 'cone,wall,dash,floorBreak', ['Claw Snap', 'Reef Wall', 'Sidestep', 'Tidal Crush']],
    ['dune', 'DUNE', 'Sand Walker', 'Tank', 'bark', 0xc89a60, 1, [], 0, 'A desert llama carrying a heavy hammer.', 'wall,cone,dash,floorBreak', ['Sand Wall', 'Dune Swing', 'Caravan Run', 'Sandstorm']],
    ['tall', 'TALL', 'Tower Guard', 'Tank', 'bark', 0x9a7a40, 1, [], 0, 'A giraffe who defends from above.', 'wall,wall,dash,floorBreak', ['Neck Guard', 'Tower Wall', 'Long Stride', 'Sky Slam']],
    ['splash', 'SPLASH', 'River Bruiser', 'Tank', 'bark', 0x4a7a9a, 1, [], 0, 'An otter that crashes in like a wave.', 'cone,wall,dash,floorBreak', ['Wave Swing', 'Dam Wall', 'Slide Rush', 'Flood Slam']],
    ['stink', 'STINK', 'Gas Guard', 'Tank', 'bark', 0x4a4a52, 1, [], 0, 'A skunk that fights from behind a cloud.', 'wall,cone,dash,floorBreak', ['Gas Shield', 'Tail Whip', 'Skunk Rush', 'Foul Quake']],
    ['dozer', 'DOZER', 'Bulldozer Mk2', 'Tank', 'bark', 0xd0a030, 1, [], 0, 'A construction robot that flattens everything.', 'wall,cone,dash,floorBreak', ['Blade Wall', 'Scoop Swing', 'Push Forward', 'Demolition']],
    ['clink', 'CLINK', 'Hermit Bot', 'Tank', 'bark', 0xb0b8c8, 1, [], 0, 'A crab-shaped robot in a metal shell.', 'wall,wall,dash,floorBreak', ['Shell Plating', 'Claw Shield', 'Scuttle', 'Clamp Down']],
    ['snooze', 'SNOOZE', 'Dream Sentinel', 'Tank', 'bark', 0x5a6a8a, 1, [], 0, 'A sleepy sloth who never loses a fight.', 'wall,cone,dash,floorBreak', ['Nap Guard', 'Yawn Swing', 'Drowsy Dash', 'Dream Crash']],
    ['rascal', 'RASCAL', 'Trash Thief', 'Assassin', 'lin', 0x70788a, 1, [], 0, 'A masked raccoon who steals the fight.', 'dash,smoke,dash,floorBreak', ['Pilfer', 'Smoke Bin', 'Sneak Dash', 'Grand Heist']],
    ['gale', 'GALE', 'Wind Watcher', 'Marksman', 'lin', 0x7ab0c8, 1, [], 0, 'An owl who shoots from the storm.', 'shot,dash,smoke,floorBreak', ['Gust Shot', 'Roll', 'Fog Veil', 'Tempest']],
    ['vault', 'VAULT', 'Pride Breaker', 'Fighter', 'bark', 0xd8a040, 1, [], 0, 'A lion who vaults into the fray.', 'wall,cone,dash,floorBreak', ['Mane Guard', 'Roar Swing', 'Vault Leap', 'Pride Crash']],
    ['mire', 'MIRE', 'Swamp Leaper', 'Assassin', 'lin', 0x4a8a4a, 1, [], 0, 'A frog that hops out of the bog.', 'dash,smoke,dash,floorBreak', ['Tongue Flick', 'Bog Mist', 'Long Hop', 'Croak Slam']],
    ['zinc', 'ZINC', 'Hover Sentry', 'Marksman', 'lin', 0xa0b8d0, 1, [], 0, 'A hovering drone with twin lasers.', 'shot,dash,smoke,floorBreak', ['Pulse Shot', 'Thruster', 'Chaff', 'Orbital Lance']],
    ['pyre', 'PYRE', 'Furnace Mech', 'Tank', 'bark', 0xc04a2a, 1, [], 0, 'A walking furnace that melts the line.', 'wall,cone,dash,floorBreak', ['Heat Shield', 'Slag Swing', 'Burner Rush', 'Meltdown']],
    ['dapple', 'DAPPLE', 'Glade Runner', 'Marksman', 'lin', 0xc08a5a, 1, [], 0, 'A deer archer who never stands still.', 'shot,dash,smoke,floorBreak', ['Antler Bolt', 'Leap', 'Dapple Veil', 'Stampede']],
    ['bruin', 'BRUIN', 'Cave Guardian', 'Tank', 'bark', 0x6a4a3a, 1, [], 0, 'A shield-bearing bear of the deep caves.', 'wall,cone,dash,floorBreak', ['Cave Wall', 'Paw Sweep', 'Bear Rush', 'Hibernate Slam']],
    ['slink', 'SLINK', 'Violet Shade', 'Assassin', 'lin', 0x9a6aa8, 1, [], 0, 'A weasel who slips between shadows.', 'dash,smoke,dash,floorBreak', ['Nip', 'Shade Cloud', 'Slip', 'Night Feast']],
    ['cairn', 'CAIRN', 'Stone Shell', 'Tank', 'bark', 0x7a8a5a, 1, [], 0, 'A tortoise built like a fortress.', 'wall,cone,dash,floorBreak', ['Shell Up', 'Stone Swing', 'Slow Roll', 'Landslide']],
    ['jolt', 'JOLT', 'Spark Hound', 'Fighter', 'lin', 0xe0d040, 1, [], 0, 'A static-charged dog on a mission.', 'dash,cone,dash,floorBreak', ['Static Bite', 'Zap Cone', 'Bolt Dash', 'Thunder Pounce']],
    ['gloom', 'GLOOM', 'Dusk Flyer', 'Marksman', 'lin', 0x3a4a6a, 1, [], 0, 'A bat who sings the sun down.', 'shot,dash,smoke,floorBreak', ['Dusk Shot', 'Flit', 'Gloom Cloud', 'Eclipse']],
    ['blaze', 'BLAZE', 'Ember Mane', 'Fighter', 'bark', 0xe05a3a, 1, [], 0, 'A lion whose mane never stops burning.', 'wall,cone,dash,floorBreak', ['Cinder Guard', 'Flame Swipe', 'Pounce', 'Wildfire']],
    ['quartz', 'QUARTZ', 'Crystal Roller', 'Tank', 'bark', 0xb0a8d8, 1, [], 0, 'An armadillo wrapped in living crystal.', 'wall,wall,dash,floorBreak', ['Facet Shield', 'Shard Spin', 'Roll Out', 'Geode Crash']],
    ['kelp', 'KELP', 'Tide Dancer', 'Assassin', 'lin', 0x3a8a7a, 1, [], 0, 'An otter who rides the current into combat.', 'dash,smoke,dash,floorBreak', ['Ripple Cut', 'Murk', 'Surf', 'Undertow']],
    ['tinder', 'TINDER', 'Spark Vixen', 'Marksman', 'lin', 0xf08a3a, 1, [], 0, 'A fox archer with a trail of sparks.', 'shot,dash,smoke,floorBreak', ['Spark Shot', 'Flicker', 'Smoke Puff', 'Firestorm']],
    ['bishop', 'BISHOP', 'Chess Guardian', 'Tank', 'bark', 0xe8e8f0, 1, [], 0, 'A white knight automaton that never retreats.', 'wall,cone,dash,floorBreak', ['Holy Guard', 'Lance Sweep', 'Knight Move', 'Checkmate']],
    ['nimbus', 'NIMBUS', 'Cloud Pilot', 'Marksman', 'lin', 0xd0e8ff, 1, [], 0, 'A tiny saucer that rains lasers.', 'shot,dash,smoke,floorBreak', ['Rain Shot', 'Drift', 'Mist', 'Thunderhead']],
    ['thistle', 'THISTLE', 'Bramble Scout', 'Assassin', 'lin', 0x8a9a5a, 1, [], 0, 'A porcupine who fights with thorns.', 'dash,smoke,dash,floorBreak', ['Thorn Jab', 'Bramble Cloud', 'Quill Rush', 'Needle Storm']],
    ['mocha', 'MOCHA', 'Peak Sniper', 'Marksman', 'lin', 0xd8b898, 1, [], 0, 'A llama who spits from the high ground.', 'shot,dash,smoke,floorBreak', ['Spit Shot', 'Hop', 'Fluff Veil', 'Sky Spit']],
    ['glacier', 'GLACIER', 'Ice Bruiser', 'Fighter', 'bark', 0xa8d0f0, 1, [], 0, 'A frozen walrus who crushes with ice.', 'wall,cone,dash,floorBreak', ['Frost Guard', 'Ice Swing', 'Slide', 'Glacial Slam']],
    ['pepper', 'PEPPER', 'Hot Mouse', 'Assassin', 'lin', 0xc86a5a, 1, [], 0, 'A tiny mouse with a big temper.', 'dash,smoke,dash,floorBreak', ['Nibble', 'Spice Cloud', 'Scurry', 'Chili Bomb']],
    ['orca', 'ORCA', 'Deep Hammer', 'Fighter', 'bark', 0x3a4a6a, 1, [], 0, 'A shark who swings a tidal hammer.', 'wall,cone,dash,floorBreak', ['Pressure Guard', 'Tidal Swing', 'Breach', 'Whirlpool']],
    ['wisp', 'WISP', 'Moon Rabbit', 'Marksman', 'lin', 0xe8d8f8, 1, [], 0, 'A rabbit who hunts by moonlight.', 'shot,dash,smoke,floorBreak', ['Moon Shot', 'Bounce', 'Glow Veil', 'Lunar Barrage']],
    ['tango', 'TANGO', 'Desert Scout', 'Fighter', 'lin', 0xd8a860, 1, [], 0, 'A meerkat who never loses the trail.', 'dash,cone,dash,floorBreak', ['Sand Slash', 'Lookout', 'Dig Dash', 'Dune Dance']],
    ['monolith', 'MONOLITH', 'Stone Titan', 'Tank', 'bark', 0x6a7a8a, 1, [], 0, 'An ancient golem that guards the way.', 'wall,cone,dash,floorBreak', ['Stone Skin', 'Quake Fist', 'Slow Advance', 'Ruin']],
    ['rhaka', 'RHAKA', 'Crimson Pack Hunter', 'Assassin', 'lin', 0x8a2a2e, 1, [], 0, 'A sleek crimson hound who hunts in a pack of shadows.', 'dash,smoke,dash,floorBreak', ['Fang Rush', 'Dust Veil', 'Pack Leap', 'Hunt Down']],
  ];
  const BASE = { lin: 'lin', bark: 'bark' };
  const SK = { netTrap: 'Q', smoke: 'E', grapple: 'Shift', pierce: 'F', wall: 'Q', cone: 'E', dash: 'Shift', floorBreak: 'F' };
  for (const r of R) {
    const [id, name, title, role, base, color, scale, acc, hue, desc, kit, names] = r;
    const b = HEROES[base], ids = kit.split(',');
    const skills = {};
    ['Q', 'E', 'Shift', 'F'].forEach((k, i) => {
      const src = Object.values(b.skills).find((s) => s.id === ids[i]) || b.skills[SK[ids[i]]];
      const proto = Object.values(HEROES.lin.skills).concat(Object.values(HEROES.bark.skills)).find((s) => s.id === ids[i]);
      skills[k] = Object.assign({}, proto || src, { name: names[i] });
      if (k !== 'F') skills[k].cd = Math.round(skills[k].cd * (0.85 + (id.length % 4) * 0.1) * 10) / 10;
    });
    const st = Object.assign({}, b.stats);
    st.hp = Math.round(st.hp * (0.92 + (name.charCodeAt(1) % 5) * 0.04)); st.speed = Math.round(st.speed * (0.94 + (name.charCodeAt(0) % 4) * 0.03) * 10) / 10;
    
    HEROES[id] = Object.assign({}, b, { id, name, title, role, color, desc, stats: st, skills, base, scale: scale, acc, hue, passive: Object.assign({}, b.passive, { name: b.passive.name }), rmb: b.rmb ? Object.assign({}, b.rmb) : null });
  }
  window.baseHero = (id) => HEROES[id].base || id;

  const _hm = heroMesh;
  heroMesh = function (def, team) {
    if (!def.base) return _hm(def, team);
    const g = _hm(Object.assign({}, HEROES[def.base], { glb: GLB['h_' + def.id] ? 'h_' + def.id : null }), team);
    if (!GLB['h_' + def.id]) {                      // 전용 모델이 없을 때만 장식으로 대체
      const col = new THREE.Color(def.color), ud = g.userData, body = ud.body || g;
      const mat = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.7), emissive: col, emissiveIntensity: 0.35, roughness: 0.5, metalness: 0.3 });
      for (const a of def.acc) if (ACC[a]) ACC[a](ud.head || body, mat, ud.torso || body);
      g.scale.setScalar(def.scale);
    }
    return g;
  };
  // 롤 같은 선택 화면 확장용: 기반 영웅의 아트를 색상만 돌려서 사용
  window.heroArt = (id) => HEROES[id].base ? 'img/pt_' + id + '.jpg' : 'img/' + id + '.jpg';
  window.heroPt = (id) => HEROES[id].base ? 'img/pt_' + id + '.jpg' : 'img/pt_' + id + '.jpg';
  window.heroHue = () => 0;
})();
