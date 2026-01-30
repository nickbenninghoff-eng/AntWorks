# Ant Works - Game Design Roadmap

> A clicker/idle game where you guide an ant colony from humble beginnings (a single ant finding a crumb) to cosmic megastructure engineers (constructing a Dyson Sphere around a star).

---

## Table of Contents

1. [Core Concept](#core-concept)
2. [The Seven Eras](#the-seven-eras)
3. [Ant Castes](#ant-castes)
4. [Resources by Era](#resources-by-era)
5. [Building Progression](#building-progression)
6. [Balance Mechanics](#balance-mechanics)
7. [Threat & Event System](#threat--event-system)
8. [Research Tree](#research-tree)
9. [Prestige System](#prestige-system-the-great-migration)
10. [UI/UX Design](#uiux-design)
11. [Numbers & Scaling](#numbers--scaling)
12. [Humor & Flavor](#humor--flavor)
13. [Tech Stack](#tech-stack-recommendations)
14. [Development Phases](#development-phases)

---

## Core Concept

**Theme:** Ants are the ultimate builders. They start small but never stop.

**Core Loop:**
1. **Click/Gather** - Actively collect resources (or auto-collect over time)
2. **Produce Ants** - Use resources to grow population
3. **Assign Roles** - Balance ant types for optimal efficiency
4. **Build Structures** - Create buildings that boost production/unlock features
5. **Research** - Unlock new technologies
6. **Expand** - Scout new territories, establish outposts
7. **Defend** - Protect against threats
8. **Progress** - Meet era requirements, advance to next era
9. **Prestige** - Eventually reset for permanent bonuses

**Design Philosophy:**
- Start with something simple, innocent, and cute (a single ant, a crumb)
- Expand into increasingly complex and grand systems
- Culminate in cosmic-scale engineering (Dyson Sphere)
- Maintain humor and charm throughout

---

## The Seven Eras

| Era | Name | Scale | Milestone Structure |
|-----|------|-------|---------------------|
| 1 | The Crumb Age | Under a backyard | The First Mound |
| 2 | The Garden Age | Yard → Park | The Grand Mound |
| 3 | The Scavenger Age | City-wide | The Junkyard Fortress |
| 4 | The Industrial Age | Regional/National | The Great Factory |
| 5 | The Surface Age | Global | The Ant Citadel |
| 6 | The Space Age | Solar System | The Orbital Ring |
| 7 | The Dyson Age | Stellar | The Dyson Sphere |

### Era Descriptions

#### Era 1: The Crumb Age
- **Setting:** Under a single backyard
- **Focus:** Basic survival, establishing the colony
- **Key Activities:** Gathering crumbs, digging tunnels, protecting the queen
- **Milestone:** Build "The First Mound" to advance

#### Era 2: The Garden Age
- **Setting:** Entire yard → neighborhood → park
- **Focus:** Agriculture, expansion, aphid husbandry
- **Key Activities:** Harvesting leaves, farming fungus, tending aphids
- **Milestone:** Build "The Grand Mound" to advance

#### Era 3: The Scavenger Age
- **Setting:** City-wide underground network
- **Focus:** Human refuse, primitive technology
- **Key Activities:** Scavenging human materials, processing electronics
- **Milestone:** Build "The Junkyard Fortress" to advance

#### Era 4: The Industrial Age
- **Setting:** Regional to national scale
- **Focus:** Manufacturing, heavy industry
- **Key Activities:** Metal processing, chemical synthesis, mass production
- **Milestone:** Build "The Great Factory" to advance

#### Era 5: The Surface Age
- **Setting:** Global ant civilization
- **Focus:** Emergence, mega-construction
- **Key Activities:** Building surface cities, global infrastructure
- **Milestone:** Build "The Ant Citadel" to advance

#### Era 6: The Space Age
- **Setting:** Solar system colonization
- **Focus:** Space exploration, asteroid mining
- **Key Activities:** Launching rockets, building orbital stations, lunar bases
- **Milestone:** Build "The Orbital Ring" to advance

#### Era 7: The Dyson Age
- **Setting:** Stellar engineering
- **Focus:** Harnessing the sun
- **Key Activities:** Harvesting stellar energy, constructing Dyson panels
- **Milestone:** Complete "The Dyson Sphere" - GAME COMPLETE

---

## Ant Castes

### Core Castes (Available from Era 1)

| Caste | Role | Gathers | Consumes | Balance Factor |
|-------|------|---------|----------|----------------|
| **Worker** | Basic labor, building, transport | Common resources (crumbs, dirt, basic materials) | Low food | Backbone - need many, but limited carry capacity |
| **Soldier** | Defense, combat, heavy lifting | Tough resources (dead insects, hard materials) | High food | Too many = food drain; too few = vulnerable to attacks |
| **Nurse** | Tends eggs/larvae, boosts growth | Cannot gather | Medium food | Required for population growth; neglect = population crash |
| **Scout** | Exploration, finds new nodes | Cannot gather (discovers resources) | Low food | Required to unlock new areas; limited by territory |
| **Forager** | Specialized food gathering | Food resources (nectar, honeydew, seeds) | Low food | Efficiency specialist; multiplies food income |
| **Queen** | Produces eggs | Cannot gather | High food | Precious; lose her = colony death. Multiple queens later |
| **Drone** | Reproduction with queen | Cannot gather | Medium food | Needed to create new queens; seasonal importance |

### Era-Specific Specialists

| Era | Specialist | Unlock Requirement | Unique Ability | Carries Forward |
|-----|------------|-------------------|----------------|-----------------|
| 2 | **Leafcutter** | Complete First Mound | Harvests plant materials 3x faster; processes leaves into fungus | Farming efficiency in all eras |
| 3 | **Engineer** | Complete Grand Mound | Combines raw resources into components; required for complex builds | Manufacturing in all eras |
| 4 | **Chemist** | Complete Junkyard Fortress | Handles hazardous materials; processes chemicals and fuel | Industrial processing; fuel production |
| 5 | **Architect** | Complete Great Factory | Designs mega-structures; reduces material waste by 20% | Construction optimization |
| 6 | **Astronaut** | Complete Ant Citadel | Survives in vacuum; gathers space resources | All space operations |
| 7 | **Solar Ant** | Complete Orbital Ring | Withstands stellar heat/radiation; harvests from the sun | Dyson construction |

### Optional Specialists (Unlocked via Research)

| Specialist | Era Available | Role |
|------------|---------------|------|
| **Medic** | Era 2+ | Heals injured ants, reduces losses from events |
| **Farmer** | Era 2+ | Tends aphids and fungus gardens with bonus yield |
| **Carrier** | Era 3+ | 5x carrying capacity, dedicated transport |
| **Builder** | Era 3+ | 2x construction speed |
| **Researcher** | Era 4+ | Generates research points passively |
| **Diplomat** | Era 4+ | Improves relations with other colonies |
| **Infiltrator** | Era 4+ | Spies on rivals, can steal resources |

---

## Resources by Era

### Era 1: The Crumb Age (12 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Crumbs | Workers, Foragers | Food, basic building | Primary early resource |
| Dirt | Workers | Tunnel construction | Abundant |
| Water Drops | Workers | Hydration (required) | Must maintain supply |
| Sand Grains | Workers | Structural support | Strengthens tunnels |
| Dead Insects | Soldiers | Protein food, chitin | Combat drops + foraging |
| Small Pebbles | Soldiers | Heavy construction | Requires strength |
| Grass Fibers | Workers | Binding material | For construction |
| Nectar | Foragers | High-energy food | Seasonal availability |
| Pollen | Foragers | Nutrition supplement | Boosts larvae growth |
| Fungal Spores | Foragers | Starts fungus farms | Unlocks Era 2 farming |
| Resin Drops | Workers | Waterproofing, adhesive | Found on plants |
| Shed Skin | Workers | Flexible material | From insects |

**Era 1 Balance:** Must balance food intake (Crumbs, Nectar, Insects) against building materials (Dirt, Sand, Pebbles). Water is a constant need. Soldiers needed for dead insects but consume more food.

---

### Era 2: The Garden Age (14 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Leaves | Leafcutters | Fungus substrate, material | Primary new resource |
| Seeds | Foragers, Workers | Long-term food storage | Can be planted |
| Flower Petals | Workers | Specialized materials | Decorative, some uses |
| Tree Bark | Leafcutters | Heavy construction | Strong material |
| Sap | Leafcutters | Adhesive, waterproofing | Sticky, valuable |
| Honeydew | Foragers (from Aphids) | High-energy food | Requires aphid husbandry |
| Root Fibers | Workers | Underground networks | Reinforcement |
| Rich Soil | Workers | Fungus farming, gardens | Better than dirt |
| Clay | Workers | Advanced structures | Moldable, strong |
| Twigs | Leafcutters, Soldiers | Large construction | Bridge building |
| Moss | Workers | Insulation, moisture | Climate control |
| Fruit Bits | Foragers | Luxury food | Morale boost |
| Aphids | Foragers | Livestock | Produce honeydew |
| Thorns | Soldiers | Defense structures | Natural weapons |

**Era 2 Balance:** Leafcutters are essential but expensive. Aphid husbandry creates passive honeydew but requires protection. Must expand territory (Scouts) to find diverse plant resources.

---

### Era 3: The Scavenger Age (16 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Sugar | Foragers | Concentrated energy | Human food goldmine |
| Bread Crumbs | Workers, Foragers | Bulk food | Abundant near humans |
| Plastic Bits | Engineers, Workers | Durable construction | Waterproof, versatile |
| Paper Scraps | Workers | Versatile material | Insulation, building |
| Cloth Fibers | Workers | Binding, insulation | Soft structures |
| Wire Fragments | Engineers | Conducting, frames | First metal |
| Glass Shards | Engineers | Windows, tools | Sharp, careful handling |
| Rubber Bits | Engineers | Seals, flexibility | Waterproofing |
| Food Wrappers | Workers | Waterproofing, roofing | Large sheets |
| Grease | Workers | Lubrication, energy | Machine maintenance |
| Cardboard | Workers, Carriers | Large structures | Light but strong |
| Aluminum Foil | Workers | Reflective, conductive | Heat management |
| Bottle Caps | Soldiers, Carriers | Modular building | Standardized parts |
| String/Thread | Workers | Binding, transport lines | Infrastructure |
| Glue Residue | Engineers | Strong adhesive | Better than sap |
| Batteries (dead) | Engineers | Early electricity | Tech experiments |

**Era 3 Balance:** Engineers are required to process many new materials. Human proximity means more threats (pesticides, feet). Need Soldiers for defense while gathering. Scouts critical to find safe routes.

---

### Era 4: The Industrial Age (16 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Iron Ore | Soldiers, Workers | Basic metal production | From earth, junkyards |
| Copper | Engineers | Wiring, electronics | Conductive |
| Aluminum | Engineers, Workers | Lightweight structures | Aerospace later |
| Silicon | Engineers | Electronics, solar cells | Tech foundation |
| Coal | Workers, Chemists | Fuel, carbon products | Energy source |
| Oil | Chemists | Fuel, plastics | Liquid gold |
| Processed Glass | Engineers | Refined material | Better than shards |
| Processed Rubber | Chemists | Seals, components | Industrial grade |
| Concrete Mix | Engineers | Mega-structures | Mass construction |
| Steel | Engineers | Strong structures | Refined iron |
| Gold | Engineers | Electronics, conductors | Rare, valuable |
| Silver | Engineers | Electronics, antibacterial | Medical uses too |
| Industrial Plastic | Chemists | Refined polymers | Versatile |
| Chemicals | Chemists | Various processing | Hazardous |
| Electricity | Engineers | Power systems | New resource type |
| Circuit Boards | Engineers | Technology | Complex component |

**Era 4 Balance:** Chemists handle hazardous materials others can't. Electricity becomes a new requirement for advanced structures. Heavy industrial output requires massive worker populations. Pollution events possible.

---

### Era 5: The Surface Age (14 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Structural Steel | Engineers, Architects | Skyscrapers, mega-builds | Mass quantities |
| Reinforced Concrete | Engineers | Foundations, mega-structures | Primary building |
| Titanium | Engineers | Aerospace grade | Strong, light |
| Fiber Optics | Engineers | Communication networks | Global connectivity |
| Solar Cells | Engineers | Renewable power | Sustainable energy |
| Rare Earth Elements | Chemists, Engineers | Advanced technology | Limited supply |
| Carbon Fiber | Chemists | High-strength material | Aerospace |
| Graphene | Chemists | Super-material | Research unlocked |
| Nuclear Fuel | Chemists | Massive power | Hazardous but powerful |
| Superconductors | Engineers | Efficient power transmission | Research unlocked |
| Advanced Polymers | Chemists | Specialized applications | Multi-use |
| Quantum Components | Engineers, Researchers | Computing | Rare tech |
| Fresh Water (stored) | Workers | Vital for massive population | Scaled up |
| Human Knowledge | Researchers | Tech acceleration | Data harvesting |

**Era 5 Balance:** Architects reduce waste on massive projects. Energy requirements skyrocket. Rare resources create bottlenecks. Must maintain surface AND underground operations.

---

### Era 6: The Space Age (14 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Asteroid Iron | Astronauts | Bulk space metal | Abundant in space |
| Asteroid Nickel | Astronauts | Alloys | Common asteroid material |
| Space Ice | Astronauts | Water, rocket fuel | From comets, moons |
| Helium-3 | Astronauts | Fusion fuel | Lunar resource |
| Platinum Metals | Astronauts | Catalysts, electronics | Valuable |
| Regolith | Astronauts | Lunar building material | Local construction |
| Solar Energy (space) | Astronauts | Abundant power | No atmosphere = more sun |
| Rocket Fuel | Chemists, Astronauts | Propulsion | Constant need |
| Radiation Shielding | Engineers, Astronauts | Protection | Essential in space |
| Space Carbon | Astronauts | Construction, materials | Asteroid sourced |
| Silicates | Astronauts | Glass, building | Common in space |
| Zero-G Alloys | Engineers | Special materials | Only made in space |
| Comet Organics | Astronauts | Complex chemistry | Rare finds |
| Magnetic Materials | Engineers | Tech, transport | Maglev systems |

**Era 6 Balance:** Astronauts are required for ALL space resources. Launch costs are huge initially. Space ice is critical for fuel and water. Must maintain Earth operations while expanding to space.

---

### Era 7: The Dyson Age (12 Resources)

| Resource | Gathered By | Used For | Notes |
|----------|-------------|----------|-------|
| Stellar Plasma | Solar Ants | Raw star material | Extreme harvesting |
| Solar Wind Particles | Solar Ants, Astronauts | Energy, matter | Continuous collection |
| Photonic Energy | Solar Ants | Pure light power | Direct sun capture |
| Heavy Elements | Solar Ants | Forged in star | Stellar metallurgy |
| Stellar Magnetic Energy | Solar Ants | Power systems | Field harvesting |
| Abundant Fusion Fuel | Astronauts, Solar Ants | Unlimited power | Hydrogen from sun |
| Dyson Panel Alloy | Engineers, Solar Ants | Sphere construction | Specialized material |
| Thermal Energy | Solar Ants | Heat conversion | Massive output |
| Gravitational Energy | Architects | Orbital mechanics | Positioning panels |
| Stellar Mass | Solar Ants | Raw matter | Sun mining |
| Coronal Material | Solar Ants | Exotic materials | Outer sun layer |
| Solar Flare Energy | Solar Ants | Burst power | Timed harvesting |

**Era 7 Balance:** Solar Ants are absolutely required. Dyson construction requires ALL previous era capabilities. Scale is astronomical - numbers become meaningless (scientific notation). Final milestone requires balance of all systems.

---

## Building Progression

### Building Categories

1. **Housing** - Ant living space (limits population)
2. **Storage** - Resource capacity
3. **Production** - Processing and manufacturing
4. **Gathering** - Improves resource collection
5. **Research** - Unlocks technologies
6. **Defense** - Protection from threats
7. **Infrastructure** - Transport, utilities
8. **Monuments** - Era milestones, prestige

---

### Era 1 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Basic Tunnel | Infrastructure | 10 Dirt | Connects chambers |
| Food Chamber | Storage | 20 Dirt, 5 Grass Fibers | Stores food resources |
| Water Reservoir | Storage | 30 Dirt, 10 Resin | Stores water (essential) |
| Nursery | Production | 25 Dirt, 10 Grass Fibers | Allows larva development |
| Queen's Chamber | Housing | 50 Dirt, 20 Pebbles | Houses Queen (required) |
| Worker Quarters | Housing | 15 Dirt, 5 Sand | Houses 50 workers |
| Soldier Barracks | Housing | 25 Dirt, 10 Pebbles | Houses 25 soldiers |
| Guard Post | Defense | 20 Pebbles, 10 Grass | Defends tunnel entrance |
| Foraging Station | Gathering | 20 Dirt, 10 Sand | +20% food gathering radius |
| Scout Outpost | Gathering | 15 Dirt, 5 Pebbles | Reveals new areas faster |
| Trash Heap | Infrastructure | 30 Dirt | Waste management (prevents disease) |
| **The First Mound** | Monument | 500 Dirt, 200 Sand, 100 Pebbles | Era 1 → Era 2 unlock |

---

### Era 2 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Fungus Farm | Production | 100 Leaves, 50 Rich Soil, 20 Fungal Spores | Produces food passively |
| Leaf Processing Plant | Production | 150 Leaves, 50 Twigs | Processes leaves faster |
| Aphid Pasture | Gathering | 100 Rich Soil, 10 Aphids | Honeydew production |
| Seed Vault | Storage | 200 Clay, 100 Seeds | Long-term food storage |
| Sap Refinery | Production | 100 Sap, 50 Bark | Produces adhesives |
| Garden Outpost | Gathering | 100 Twigs, 50 Leaves | Expands territory |
| Pheromone Highway | Infrastructure | 200 Resin, 100 Sap | +50% transport speed |
| Compost Chamber | Production | 100 Rich Soil, 50 Leaves | Generates Rich Soil |
| Thorn Barrier | Defense | 150 Thorns, 50 Sap | Deters predators |
| Royal Nursery | Production | 200 Clay, 100 Rich Soil | Can raise new Queens |
| **The Grand Mound** | Monument | 2000 Clay, 1000 Leaves, 500 Twigs | Era 2 → Era 3 unlock |

---

### Era 3 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Recycling Center | Production | 500 Plastic, 200 Cardboard | Converts scrap to materials |
| Sugar Refinery | Production | 300 Sugar, 100 Glass | Concentrated food production |
| Wire Workshop | Production | 400 Wire, 100 Rubber | Electronics components |
| Scrap Warehouse | Storage | 1000 Cardboard, 200 Plastic | Massive storage |
| Urban Outpost | Gathering | 500 Plastic, 300 Bottle Caps | City territory expansion |
| Material Sorting | Production | 600 Cardboard, 200 String | Auto-sorts gathered resources |
| Tech Salvage Lab | Research | 500 Circuit Boards, 200 Wire | Unlocks tech research |
| Power Cell Bank | Infrastructure | 100 Batteries, 50 Wire | Stores electricity |
| Underground Highway | Infrastructure | 2000 Concrete Mix, 500 Steel | +100% transport colony-wide |
| Defense Grid | Defense | 500 Wire, 200 Glass | Early warning system |
| **Junkyard Fortress** | Monument | 10000 Plastic, 5000 Metal, 2000 Electronics | Era 3 → Era 4 unlock |

---

### Era 4 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Foundry | Production | 5000 Iron, 1000 Coal | Produces Steel |
| Chemical Plant | Production | 3000 Chemicals, 1000 Industrial Plastic | Processes hazardous materials |
| Assembly Line | Production | 10000 Steel, 2000 Circuit Boards | Mass manufacturing |
| Power Generator | Infrastructure | 5000 Coal, 2000 Steel | Produces Electricity |
| Research Hive | Research | 5000 Circuit Boards, 1000 Gold | Generates research points |
| Mining Operation | Gathering | 8000 Steel, 2000 Concrete | Deep earth resources |
| Industrial Complex | Production | 20000 Steel, 5000 Concrete | All production +25% |
| Oil Refinery | Production | 5000 Oil, 2000 Steel | Fuel production |
| Robotics Bay | Production | 10000 Circuit Boards, 2000 Gold | Automated workers |
| Nuclear Plant | Infrastructure | 2000 Nuclear Fuel, 10000 Concrete | Massive power |
| **The Great Factory** | Monument | 100000 Steel, 50000 Concrete, 10000 Electronics | Era 4 → Era 5 unlock |

---

### Era 5 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Skyscraper Hive | Housing | 500K Steel, 200K Concrete | Houses millions |
| Solar Farm | Infrastructure | 100K Solar Cells, 50K Steel | Clean massive power |
| Data Center | Research | 200K Circuit Boards, 50K Fiber Optics | Quantum computing |
| Mega-Factory | Production | 1M Steel, 500K Concrete | All production +50% |
| Transport Hub | Infrastructure | 300K Steel, 100K Fiber Optics | Global logistics |
| Global Defense Grid | Defense | 500K Steel, 100K Electronics | Worldwide protection |
| Arcology | Housing | 2M Steel, 1M Concrete | Self-sustaining city |
| Graphene Lab | Research | 100K Carbon, 50K Graphene | Advanced materials research |
| Launch Prep Facility | Infrastructure | 1M Titanium, 500K Rocket Fuel | Space era prep |
| **The Ant Citadel** | Monument | 10M Steel, 5M Concrete, 1M Advanced Materials | Era 5 → Era 6 unlock |

---

### Era 6 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Launch Facility | Infrastructure | 5M Titanium, 2M Fuel | Launches to orbit |
| Orbital Station | Housing | 10M Space Metals, 5M Shielding | Space housing |
| Asteroid Mine | Gathering | 20M Space Metals | Harvests asteroids |
| Lunar Base | Housing | 50M Regolith, 10M Metals | Moon colony |
| Generation Ship Dock | Production | 100M Metals, 20M Electronics | Builds colony ships |
| Space Elevator | Infrastructure | 200M Carbon Fiber | Cheap Earth-to-orbit |
| Helium-3 Extractor | Gathering | 30M Regolith | Fusion fuel harvesting |
| Fuel Depot | Storage | 50M Space Ice | Orbital refueling |
| Zero-G Foundry | Production | 80M Space Metals | Makes special alloys |
| **The Orbital Ring** | Monument | 500M Space Metals, 100M Advanced Materials | Era 6 → Era 7 unlock |

---

### Era 7 Buildings

| Building | Category | Cost | Effect |
|----------|----------|------|--------|
| Solar Collector Array | Gathering | 1B Dyson Alloy | Harvests sun energy |
| Stellar Forge | Production | 5B Stellar Materials | Creates heavy elements |
| Energy Transmission Hub | Infrastructure | 2B Superconductors | Beams power to colonies |
| Dyson Panel Factory | Production | 10B Various | Mass produces panels |
| Stellar Shield | Defense | 3B Dyson Alloy | Protects from flares |
| Sun-Diver Station | Gathering | 5B Heat-Resistant | Close solar approach |
| Mercury Disassembler | Gathering | 50B Various | Breaks down planet for materials |
| **The Dyson Sphere** | Monument | 1T+ Dyson Alloy, 500B Energy | GAME COMPLETE |

---

## Balance Mechanics

### Population Balance

Each ant type has:
- **Food consumption** (per second)
- **Water consumption** (per second)
- **Housing requirement**

```
Total Food Needed = Sum of (Ant Count × Food Rate per Type)
Total Water Needed = Sum of (Ant Count × Water Rate per Type)
```

**If consumption > production → ants start dying.**

### Consumption Rates by Caste

| Caste | Food/sec | Water/sec | Housing |
|-------|----------|-----------|---------|
| Worker | 1 | 0.5 | 1 |
| Soldier | 2 | 1 | 2 |
| Nurse | 1.5 | 0.5 | 1 |
| Scout | 0.8 | 0.3 | 1 |
| Forager | 1 | 0.5 | 1 |
| Queen | 5 | 2 | 10 |
| Drone | 1.5 | 0.5 | 1 |
| Specialists | 2-3 | 1 | 2 |

### Ant Production Chain

```
Queen lays Eggs → Eggs need Nurses → Larvae emerge → Larvae need Food → Adults emerge
```

- **Egg to Larva:** 30 seconds (reduced by Nurses)
- **Larva to Adult:** 60 seconds (needs food input)
- **Adult type:** Determined by ratio settings or auto-balance

### Resource Dependencies

Some resources require others to gather:

| Resource | Requires |
|----------|----------|
| Honeydew | Aphids (must be tended) |
| Fungus | Leaves (processed) |
| Steel | Iron + Coal + Foundry |
| Electricity | Power Generator running |
| Space resources | Astronaut ants + Launch capability |

### Defense vs Production Trade-off

- Soldiers consume 2x food of workers
- Soldiers can't gather most resources
- But without soldiers:
  - Rival colonies raid your food
  - Predators kill workers
  - Can't gather tough resources

**Optimal ratio varies by era and threats.**

### Specialist Costs

Era specialists are expensive:
- Take longer to mature
- Consume more resources
- But multiply effectiveness in their domain

### Expansion Limits

- Territory limited by Scout discoveries
- Each area has finite resources (regenerate slowly)
- Must expand to sustain growth
- Expansion needs Soldiers (protection) + Workers (building) + Scouts (finding)

---

## Threat & Event System

### Predator Attacks (Varies by Era)

| Era | Threats | Countered By |
|-----|---------|--------------|
| 1-2 | Birds, Spiders, Anteaters | Soldiers, Guard Posts, Thorn Barriers |
| 3 | Humans (feet, pesticides), Rival colonies | Defense Grid, Urban Outposts, Soldiers |
| 4-5 | Exterminators, Environmental damage | Advanced defenses, Political influence |
| 6-7 | Cosmic threats, Solar flares | Stellar shields, Redundancy |

### Negative Events

| Event | Effect | Mitigation |
|-------|--------|------------|
| Rainstorm | Floods tunnels, kills ants | Deep tunnels, drainage |
| Drought | Water shortage | Larger reservoirs |
| Disease | Kills % of population | Medic ants, sanitation |
| Rival Raid | Steals resources | Soldiers, defenses |
| Human Discovery | Destroys surface structures | Stay hidden, relocate |
| Solar Flare | Damages space structures | Stellar shields |

### Positive Events

| Event | Effect |
|-------|--------|
| Picnic Bonanza | Massive food windfall |
| Friendly Colony | Merger, population boost |
| Mutation | Free specialist ant |
| Resource Discovery | New high-yield node found |
| Tech Breakthrough | Free research completion |

---

## Research Tree

### Research Categories

1. **Biology** - Ant improvements
2. **Engineering** - Building efficiency
3. **Chemistry** - Material processing
4. **Military** - Combat improvements
5. **Logistics** - Transport, storage
6. **Exploration** - Scouting, territory
7. **Megastructures** - Era monuments

### Sample Technologies

#### Era 1-2
- Efficient Tunneling (-20% dirt needed)
- Pheromone Trails (+30% transport speed)
- Fungus Cultivation (unlock Fungus Farms)
- Soldier Training (+25% combat)
- Food Preservation (-20% spoilage)
- Queen Fertility (+50% egg rate)

#### Era 3-4
- Electrical Systems (unlock power buildings)
- Metal Processing (unlock Foundry)
- Advanced Manufacturing (+50% production)
- Chemical Synthesis (unlock Chemist ant)
- Mass Production (2x assembly output)
- Robotic Assistance (auto-workers)

#### Era 5-6
- Rocket Propulsion (unlock space)
- Zero-G Construction (space building efficiency)
- Fusion Power (unlock nuclear plants)
- Orbital Mechanics (space logistics)
- Radiation Hardening (space survival)
- Asteroid Mining Tech (unlock asteroid resources)

#### Era 7
- Stellar Approach (unlock Solar Ants)
- Dyson Engineering (unlock sphere construction)
- Star Lifting (harvest stellar mass)
- Energy Beaming (transmit power)
- Gravitational Manipulation (panel positioning)

---

## Prestige System: "The Great Migration"

### Trigger
Complete the Dyson Sphere OR reach certain milestones.

### Process
1. Colony sends generation ships to new star system
2. Most progress resets
3. Gain permanent bonuses based on achievements

### What You Keep
- Evolutionary Points (prestige currency)
- Unlocked ant mutations
- Some blueprints
- Achievement records

### Bonuses Per Reset
- +X% all resource gathering
- +X% population growth
- Unlock new ant mutations
- Start with advanced ants
- Skip early research

### Prestige Tiers

| Tier | Requirement | Bonus |
|------|-------------|-------|
| Colony I | First Dyson Sphere | +10% all, mutations unlocked |
| Colony II | 5 Dyson Spheres | +25% all, start Era 2 |
| Colony III | 25 Dyson Spheres | +50% all, start Era 3 |
| Swarm | 100 Dyson Spheres | +100% all, start Era 4 |
| Galactic | 1000 Dyson Spheres | Transcendence mechanics |

---

## UI/UX Design

### Main View Evolution

| Era | Visual Style |
|-----|--------------|
| 1-2 | Classic ant farm cross-section (underground) |
| 3 | Urban underground + surface glimpses |
| 4 | Industrial complex, factories |
| 5 | Surface city + underground combo |
| 6 | Split view: Earth + Space |
| 7 | Solar system view, sun central |

### Core UI Elements

#### 1. Resource Bar (top)
- Shows current resources, production rate
- Expandable/collapsible for many resources
- Warning indicators for shortages

#### 2. Population Panel (left)
- Ant counts by type
- Assignment sliders
- Birth/death rates
- Housing capacity

#### 3. Building Panel (right)
- Available structures
- Costs and requirements
- Build queue
- Categories/tabs

#### 4. Colony View (center)
- Interactive colony visualization
- Click to build
- See ants working
- Zoom in/out

#### 5. Tech Tree (overlay)
- Visual research tree
- Current research progress
- Unlocks preview

#### 6. Era Progress (bottom)
- Requirements for next era
- Monument construction progress
- Milestone checklist

---

## Numbers & Scaling

### Population Scaling

| Era | Target Population |
|-----|-------------------|
| 1 | 100 - 1,000 |
| 2 | 1,000 - 100,000 |
| 3 | 100K - 10M |
| 4 | 10M - 1B |
| 5 | 1B - 1T |
| 6 | 1T - 1Qa |
| 7 | Scientific notation |

### Resource Notation

- K = Thousand
- M = Million
- B = Billion
- T = Trillion
- Qa = Quadrillion
- Beyond: Scientific (1e18)

### Click Value Scaling

Active clicking provides bonus but idle always progresses.

---

## Humor & Flavor

### Ant Names for Things

| Human Term | Ant Term |
|------------|----------|
| Sun | The Great Bright / The Crumb in the Sky |
| Moon | The Night Crumb |
| Stars | The Distant Crumbs |
| Rain | Sky Water Terror |
| Humans | The Colossi / The Careless Giants |
| Winter | The Long Dark Cold |
| Picnic | Holy Ground / The Blessing |
| Anteater | The Long-Tongue Doom |
| Space | The Great Empty |
| Dyson Sphere | The Final Nest |

### News Ticker Examples

- "Worker #847,293 promoted to Senior Crumb Analyst. Morale at all-time high."
- "Scout returns with news: There is more world beyond the fence. Colony shook."
- "Human detected. Everyone act natural."
- "Rival colony sends envoy. Queen responds: 'New tunnels look nice. Would be a shame if something happened to them.'"
- "Scientists confirm The Great Bright is very far away. 'Like, really far,' reports lead researcher."
- "Surface expedition successful. Humans remain unaware. As planned."
- "First rocket launch! Several workers ask 'why' and are reassigned to crumb duty."
- "Dyson Sphere 0.0000001% complete. Queen declares 'excellent progress.'"

### Achievements

| Achievement | Requirement |
|-------------|-------------|
| "First Steps" | Dig your first tunnel |
| "Crumb Hoarder" | Store 1,000 crumbs |
| "The Swarm" | Reach 1,000,000 ants |
| "What's Up There?" | Build first surface structure |
| "The Colossi Know" | Be discovered by humans |
| "Small Step, Giant Colony" | First space launch |
| "Pale Blue Dot" | View Earth from space |
| "Stellar Ambitions" | Begin Dyson construction |
| "We Harnessed a Star" | Complete the Dyson Sphere |
| "Type II Civilization" | Ascend for the first time |
| "Not Bad for Bugs" | Complete 10 Dyson Spheres |

---

## Tech Stack Recommendations

### Web (Recommended for Start)

- **Framework:** React or Vue for UI
- **Rendering:** PixiJS or Phaser for colony view
- **State:** Redux or Zustand for game state
- **Save:** LocalStorage + export/import codes
- **Numbers:** break_infinity.js for big numbers

### Alternative: Unity/Godot

- Better for mobile later
- More complex setup
- Native performance

---

## Development Phases

### Phase 1: Core Prototype
- [ ] Basic clicking mechanic
- [ ] Simple resource gathering (crumbs, dirt)
- [ ] Worker ant production
- [ ] Basic tunnel building
- [ ] Save/load system

### Phase 2: Era 1 Complete
- [ ] All Era 1 resources (12)
- [ ] All Era 1 buildings
- [ ] Core ant castes (Worker, Soldier, Nurse, Scout, Forager, Queen, Drone)
- [ ] Basic balance tuning
- [ ] First Mound monument

### Phase 3: Era 2 + Systems
- [ ] Era 2 resources and buildings
- [ ] Leafcutter specialist
- [ ] Research tree (basic)
- [ ] Events system (positive/negative)
- [ ] Threat/defense mechanics

### Phase 4: Era 3-4
- [ ] Scavenger Age content
- [ ] Industrial Age content
- [ ] Engineer and Chemist specialists
- [ ] Expanded research tree
- [ ] News ticker / flavor text

### Phase 5: Late Game
- [ ] Era 5-7 content
- [ ] Astronaut and Solar Ant specialists
- [ ] Space mechanics
- [ ] Dyson Sphere construction
- [ ] Prestige system

### Phase 6: Polish & Launch
- [ ] UI/UX polish
- [ ] Sound effects / music
- [ ] Achievement system
- [ ] Balance pass
- [ ] Beta testing
- [ ] Web launch

### Phase 7: Post-Launch
- [ ] Mobile port consideration
- [ ] Community feedback integration
- [ ] Additional content updates
- [ ] Quality of life improvements

---

## Notes & Ideas for Future Consideration

- **Multiplayer/Social:** Colony comparisons, trading, alliances?
- **Seasonal Events:** Holiday-themed content
- **Challenge Modes:** Speed runs, limited resources, ironman
- **Modding Support:** Let players create custom content
- **Lore/Story:** Hidden narrative about ant civilization history
- **Add mapping feature discoverable through gameplay in the 2nd era.
Era 2 Mapping feature: 
  ERA 2 TRANSITION: THE GREAT MAPPING

  When the player builds The First Mound and advances to Era 2, everything changes.

  The Revelation

  ┌─────────────────────────────────────────────────────────┐
  │                     ERA 2 BEGINS                        │
  │                  The Age of Discovery                   │
  ├─────────────────────────────────────────────────────────┤
  │                                                         │
  │  Your colony has grown beyond mere survival.            │
  │  Your scouts have traveled far, and now...              │
  │  they begin to UNDERSTAND.                              │
  │                                                         │
  │  The random chaos of the world begins to take shape.    │
  │  What seemed like fortune and misfortune were           │
  │  patterns all along.                                    │
  │                                                         │
  │  Your scouts can now CREATE MAPS.                       │
  │                                                         │
  │  ┌──────────────────────────────┐                      │
  │  │     THE WORLD REVEALED       │                      │
  │  │                              │                      │
  │  │    [Garden]    [Lawn]        │                      │
  │  │        \        /            │                      │
  │  │         [COLONY]             │                      │
  │  │        /        \            │                      │
  │  │   [Porch]    [Compost]       │                      │
  │  │                              │                      │
  │  └──────────────────────────────┘                      │
  │                                                         │
  │  "So THAT'S where the nectar was coming from..."        │
  │  "The raids... they came from the rival colony          │
  │   to the east. Now we know."                            │
  │                                                         │
  └─────────────────────────────────────────────────────────┘

  What Era 2 Unlocks
  ┌────────────────────────────┬─────────────────────────────────────┐
  │    Era 1 (Probability)     │          Era 2 (Geography)          │
  ├────────────────────────────┼─────────────────────────────────────┤
  │ Random resource finds      │ Target specific areas for resources │
  ├────────────────────────────┼─────────────────────────────────────┤
  │ Vague raid warnings        │ See threats approaching on map      │
  ├────────────────────────────┼─────────────────────────────────────┤
  │ Unknown threat direction   │ Fortify specific borders            │
  ├────────────────────────────┼─────────────────────────────────────┤
  │ Boss "somewhere out there" │ Boss locations marked               │
  ├────────────────────────────┼─────────────────────────────────────┤
  │ Scouts explore randomly    │ Scouts sent to specific areas       │
  ├────────────────────────────┼─────────────────────────────────────┤
  │ Everything is mysterious   │ Everything has a place              │
  └────────────────────────────┴─────────────────────────────────────┘
  Retroactive Revelation

  Era 2's map is partially filled based on Era 1 activity:
  - More scouts in Era 1 = more areas revealed at Era 2 start
  - Resources you found = areas that contain them now visible
  - Bosses you killed = those areas are "cleared"

  "All those times your scouts found nectar? There's a garden to the north. All those raids? A rival colony lies to the 
  east. The chaos had geography all along—you just couldn't see it."


---

*This document is a living roadmap. Update as development progresses and design evolves.*
