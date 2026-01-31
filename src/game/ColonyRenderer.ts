import { Application, Graphics, Container, Text, TextStyle } from 'pixi.js'
import { ANT_SPEED, CLICK_PARTICLE_COUNT, CLICK_PARTICLE_LIFETIME } from './constants'
import { AntId, BuildingId, WorkerAssignments } from '../types'
import {
  EnemyType,
  EnemyInstance,
  CorpseInstance,
  ENEMY_VISUALS,
  getEnemySpeed,
  getCorpseValue
} from '../types/enemies'

type AntTask = 'crumbs' | 'dirt' | 'water' | 'sand' | 'idle'

// Visual configurations for each ant type
const ANT_VISUALS: Record<AntId, {
  scale: number
  abdomenColor: number
  thoraxColor: number
  headColor: number
  eyeColor: number
  hasWings?: boolean
  headScale?: number  // Relative head size
  legLength?: number  // Relative leg length
}> = {
  queen: {
    scale: 1.3,
    abdomenColor: 0xD4A017,   // Golden amber
    thoraxColor: 0x8B6914,    // Darker gold
    headColor: 0xB8860B,      // Dark goldenrod
    eyeColor: 0x1A1A1A,
    headScale: 0.8            // Smaller head relative to body
  },
  worker: {
    scale: 0.8,
    abdomenColor: 0x1A1A1A,   // Black
    thoraxColor: 0x2D2D2D,    // Dark gray
    headColor: 0x1A1A1A,      // Black
    eyeColor: 0xFFFFFF
  },
  soldier: {
    scale: 1.0,
    abdomenColor: 0x0D0D0D,   // Very dark black
    thoraxColor: 0x1A1A1A,    // Black
    headColor: 0x0D0D0D,      // Very dark
    eyeColor: 0xCC0000,       // Red eyes
    headScale: 1.3            // Larger head with mandibles
  },
  forager: {
    scale: 0.85,
    abdomenColor: 0x8B4513,   // Saddle brown (reddish)
    thoraxColor: 0x654321,    // Dark brown
    headColor: 0x8B4513,      // Saddle brown
    eyeColor: 0xFFFFFF
  },
  nurse: {
    scale: 0.7,
    abdomenColor: 0xD2B48C,   // Tan/cream
    thoraxColor: 0xC4A67A,    // Lighter brown
    headColor: 0xD2B48C,      // Tan
    eyeColor: 0x333333
  },
  scout: {
    scale: 0.8,
    abdomenColor: 0x2F1810,   // Very dark brown
    thoraxColor: 0x3D2314,    // Dark brown
    headColor: 0x2F1810,      // Very dark brown
    eyeColor: 0xFFFFFF,
    legLength: 1.3            // Longer legs for speed
  },
  drone: {
    scale: 0.95,
    abdomenColor: 0x4A3728,   // Medium brown
    thoraxColor: 0x5D4A3A,    // Lighter brown
    headColor: 0x4A3728,      // Medium brown
    eyeColor: 0xFFFFFF,
    hasWings: true
  }
}
type AntState = 'traveling' | 'at_node' | 'working' | 'surfaceExploring'

interface Ant {
  x: number
  y: number
  container: Container
  direction: number // -1 left, 1 right
  legPhase: number
  task: AntTask
  state: AntState
  waitTime: number  // Time to wait at destination
  antType: AntId    // Type of ant (worker, soldier, queen, etc.)
  // Path following
  currentNodeId: string | null  // Current node the ant is at (or traveling from)
  targetNodeId: string | null   // Node the ant is traveling to
  path: string[]                // List of node IDs to follow
  pathIndex: number             // Current position in path
  edgeProgress: number          // Progress along current edge (0-1)
  // Surface exploration (for scouts)
  surfaceTargetX: number        // Target X position when exploring surface
  surfaceExploreTime: number    // Time spent exploring before returning
}

interface ClickParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  graphics: Graphics
}

interface Chamber {
  x: number
  y: number
  width: number
  height: number
  type: BuildingId | 'queen'
  container: Container
  instanceIndex: number  // Which instance of this building type (0, 1, 2, etc.)
}

// Locations for ant pathfinding
interface Location {
  x: number
  y: number
}

// Node types in the tunnel network
type TunnelNodeType = 'queen' | 'surface' | 'junction' | 'building'

// Node in the tunnel network graph
interface TunnelNode {
  id: string
  x: number
  y: number
  type: TunnelNodeType
  buildingType?: BuildingId  // If type is 'building'
  maxConnections: number     // Max edges this node can have
  connections: string[]      // IDs of connected nodes
  depth: number              // Distance from queen (in hops)
}

// Edge connecting two nodes
interface TunnelEdge {
  id: string
  fromId: string
  toId: string
  width: number
}

// Connection limits by node type
const NODE_CONNECTION_LIMITS: Record<TunnelNodeType, number> = {
  queen: 5,      // 4-6 direct connections from queen
  surface: 1,    // Surface only connects to one tunnel
  junction: 3,   // 1 parent + 2 children
  building: 4    // 1 parent + 3 children
}

// Minimum distance between nodes
const MIN_NODE_DISTANCE = 60

// Tunnel length options (short, medium, long) with dirt storage bonus
const TUNNEL_LENGTHS: Record<string, { length: number; dirtStorage: number }> = {
  short: { length: 50, dirtStorage: 5 },
  medium: { length: 90, dirtStorage: 10 },
  long: { length: 130, dirtStorage: 15 }
}
type TunnelLengthType = keyof typeof TUNNEL_LENGTHS

// Tunnel width by depth
const getTunnelWidth = (depth: number): number => Math.max(10, 20 - depth * 2)

export class ColonyRenderer {
  private app: Application | null = null
  private ants: Ant[] = []
  private particles: ClickParticle[] = []
  private chambers: Chamber[] = []

  // World container for zoom/pan
  private worldContainer: Container | null = null

  // Zoom state
  private currentZoom = 1.0
  private minZoom = 0.4
  private maxZoom = 1.5
  private targetZoom = 1.0
  private zoomSpeed = 0.1

  // Pan state
  private isPanning = false
  private panStartX = 0
  private panStartY = 0
  private panStartPosX = 0
  private panStartPosY = 0

  // Layers
  private backgroundLayer: Container | null = null
  private tunnelLayer: Graphics | null = null
  private chamberLayer: Container | null = null
  private antLayer: Container | null = null
  private particleLayer: Container | null = null
  private surfaceLayer: Container | null = null
  private moundGraphics: Graphics | null = null
  private enemyLayer: Container | null = null
  private corpseLayer: Container | null = null

  // Enemy and corpse tracking
  private enemies: EnemyInstance[] = []
  private corpses: CorpseInstance[] = []
  private activeRaidId: string | null = null

  private initialized = false
  private width = 0
  private height = 0

  // Worker assignments for ant task routing
  private workerAssignments: WorkerAssignments = {
    crumbs: 0,
    dirt: 0,
    water: 0,
    sand: 0,
    grassFibers: 0,
    idle: 0
  }

  // Building counts for dynamic rendering
  private buildingCounts: Record<BuildingId, number> = {
    basicTunnel: 0,
    foodChamber: 0,
    waterReservoir: 0,
    workerQuarters: 0,
    antMound: 0,
    // New Era 1 buildings
    nursery: 0,
    queensChamber: 0,
    soldierBarracks: 0,
    guardPost: 0,
    foragingStation: 0,
    scoutOutpost: 0,
    trashHeap: 0,
    theFirstMound: 0
  }

  // Key locations for ant pathfinding
  private tunnelLocations: Location[] = []

  // Node-based tunnel network
  private tunnelNodes: Map<string, TunnelNode> = new Map()
  private tunnelEdges: Map<string, TunnelEdge> = new Map()
  private tunnelSeed: number = 12345  // Seed for consistent random generation
  private nodeIdCounter: number = 0
  private edgeIdCounter: number = 0

  // Pending dirt storage bonus from newly built tunnels
  private pendingDirtStorageBonus: number = 0

  async init(container: HTMLElement, width: number, height: number): Promise<void> {
    if (this.initialized) return

    this.width = width
    this.height = height

    this.app = new Application()

    await this.app.init({
      width,
      height,
      backgroundColor: 0x87CEEB, // Sky blue
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    })

    container.appendChild(this.app.canvas)

    // Create world container for zoom/pan
    this.worldContainer = new Container()
    this.app.stage.addChild(this.worldContainer)

    // Create layers in order (back to front)
    this.backgroundLayer = new Container()
    this.tunnelLayer = new Graphics()
    this.chamberLayer = new Container()
    this.antLayer = new Container()
    this.particleLayer = new Container()
    this.surfaceLayer = new Container()
    this.corpseLayer = new Container()   // Dead enemies on surface
    this.enemyLayer = new Container()    // Active enemies

    // Add all layers to world container (for zoom)
    this.worldContainer.addChild(this.backgroundLayer)
    this.worldContainer.addChild(this.tunnelLayer)
    this.worldContainer.addChild(this.chamberLayer)
    this.worldContainer.addChild(this.antLayer)
    this.worldContainer.addChild(this.particleLayer)
    this.worldContainer.addChild(this.surfaceLayer)
    this.worldContainer.addChild(this.corpseLayer)  // Corpses above surface, below enemies
    this.worldContainer.addChild(this.enemyLayer)   // Enemies on top

    // Set pivot to center for zoom
    this.worldContainer.pivot.set(width / 2, height / 2)
    this.worldContainer.position.set(width / 2, height / 2)

    // Draw the colony
    this.drawBackground()
    this.drawSurface()

    // Initialize the base tunnel network (main shaft from surface to queen)
    this.initBaseTunnels()
    this.drawTunnels()

    // Create queen's chamber (always present)
    this.createChamber(width / 2 - 50, height / 2 - 40, 100, 80, 'queen', 0)

    // Initialize key locations for ant pathfinding
    this.setupLocations()

    // Start animation loop
    this.app.ticker.add((ticker) => this.update(ticker.deltaMS))

    this.initialized = true
  }

  private setupLocations(): void {
    const centerX = this.width / 2

    // Build tunnel locations from nodes
    this.tunnelLocations = []

    for (const node of this.tunnelNodes.values()) {
      // Add junction and building nodes as tunnel locations
      if (node.type === 'junction' || node.type === 'building') {
        this.tunnelLocations.push({ x: node.x, y: node.y })
      }
    }

    // Ensure we have at least the queen area
    if (this.tunnelLocations.length === 0) {
      this.tunnelLocations.push({ x: centerX, y: this.height / 2 })
    }
  }

  private drawBackground(): void {
    if (!this.backgroundLayer) return

    const bg = new Graphics()

    // Calculate extended bounds for zoom out (minZoom = 0.4, so need ~2.5x size)
    const padding = Math.max(this.width, this.height)  // Extra padding for zoom
    const extendedWidth = this.width + padding * 2
    const extendedHeight = this.height + padding * 2
    const offsetX = -padding
    const offsetY = -padding

    // Sky gradient (top portion) - extend above and to sides
    const skyHeight = 60
    bg.rect(offsetX, offsetY, extendedWidth, skyHeight + padding)
    bg.fill(0x87CEEB)

    // Underground gradient layers - extend to sides and below
    const groundStart = skyHeight
    const layers = [
      { y: groundStart, height: 30, color: 0x8B4513 },      // Topsoil - brown
      { y: groundStart + 30, height: 40, color: 0x6B3510 }, // Darker soil
      { y: groundStart + 70, height: 60, color: 0x5D4037 }, // Clay layer
      { y: groundStart + 130, height: extendedHeight, color: 0x4E342E }, // Deep earth (extends to bottom)
    ]

    for (const layer of layers) {
      bg.rect(offsetX, layer.y, extendedWidth, layer.height)
      bg.fill(layer.color)
    }

    // Add some rock textures - spread across extended area
    for (let i = 0; i < 40; i++) {
      const x = offsetX + Math.random() * extendedWidth
      const y = 100 + Math.random() * (extendedHeight - 120)
      const size = 3 + Math.random() * 8
      bg.circle(x, y, size)
      bg.fill(0x3E2723)
    }

    // Add some lighter dirt patches - spread across extended area
    for (let i = 0; i < 30; i++) {
      const x = offsetX + Math.random() * extendedWidth
      const y = 80 + Math.random() * (extendedHeight - 100)
      const size = 5 + Math.random() * 12
      bg.circle(x, y, size)
      bg.fill(0x795548)
    }

    this.backgroundLayer.addChild(bg)
  }

  private drawSurface(): void {
    if (!this.surfaceLayer) return

    const surface = new Graphics()

    // Calculate extended bounds for zoom out (same as background)
    const padding = Math.max(this.width, this.height)
    const extendedWidth = this.width + padding * 2
    const offsetX = -padding

    // Grass line - extended for zoom
    const grassY = 55
    surface.rect(offsetX, grassY, extendedWidth, 8)
    surface.fill(0x4CAF50)

    // Grass blades - extended for zoom
    for (let x = offsetX; x < offsetX + extendedWidth; x += 4) {
      const height = 5 + Math.random() * 10
      const lean = (Math.random() - 0.5) * 4

      surface.moveTo(x, grassY)
      surface.lineTo(x + lean, grassY - height)
      surface.stroke({ width: 2, color: 0x388E3C })
    }

    // Add some flowers - spread across extended area
    const flowerColors = [0xFF5722, 0xFFEB3B, 0xE91E63, 0x9C27B0]
    for (let i = 0; i < 24; i++) {  // More flowers for extended area
      const x = offsetX + 30 + Math.random() * (extendedWidth - 60)
      const y = grassY - 8 - Math.random() * 8
      const color = flowerColors[Math.floor(Math.random() * flowerColors.length)]

      // Stem
      surface.moveTo(x, grassY)
      surface.lineTo(x, y + 5)
      surface.stroke({ width: 1, color: 0x2E7D32 })

      // Flower
      surface.circle(x, y, 3)
      surface.fill(color)
    }

    this.surfaceLayer.addChild(surface)

    // Create mound graphics (will be drawn by drawMound)
    this.moundGraphics = new Graphics()
    this.surfaceLayer.addChild(this.moundGraphics)

    // Draw initial mound (level 0 = base mound)
    this.drawMound(0)
  }

  // Draw the ant mound based on its level (0 = base, higher = bigger)
  private drawMound(level: number): void {
    if (!this.moundGraphics) return

    this.moundGraphics.clear()

    const grassY = 55
    const moundX = this.width / 2
    const moundBaseY = grassY + 5

    // Base mound size
    const baseWidth = 25
    const baseHeight = 14

    // Scale mound based on level (each level adds size)
    const growthFactor = 1 + level * 0.15  // 15% bigger per level
    const moundWidth = baseWidth * growthFactor
    const moundHeight = baseHeight * growthFactor

    // Calculate mound top position (rises as it grows)
    const moundTopY = moundBaseY - moundHeight

    // Sand colors (light to dark for depth)
    const sandLight = 0xE8DCC4    // Light sand (highlight)
    const sandMid = 0xD4C4A8      // Mid sand (main color)
    const sandDark = 0xB8A88A     // Dark sand (shadow)
    const sandDarker = 0x9C8B6E   // Darker sand (base shadow)

    // Draw mound as layered dome shape for 3D effect
    // Layer 1: Base shadow (widest, darkest)
    this.moundGraphics.ellipse(moundX, moundBaseY, moundWidth * 1.05, moundHeight * 0.25)
    this.moundGraphics.fill(sandDarker)

    // Layer 2: Main mound body - draw as stacked ellipses for dome effect
    const layers = 6
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1)  // 0 to 1, bottom to top
      const layerY = moundBaseY - moundHeight * t * 0.85
      const layerWidth = moundWidth * (1 - t * 0.5)  // Gets narrower toward top
      const layerHeight = moundHeight * 0.18

      // Interpolate color from dark (bottom) to mid (top)
      const colorT = t * 0.7  // Don't go full light, save that for highlight
      const r = Math.floor(((sandDark >> 16) & 0xFF) * (1 - colorT) + ((sandMid >> 16) & 0xFF) * colorT)
      const g = Math.floor(((sandDark >> 8) & 0xFF) * (1 - colorT) + ((sandMid >> 8) & 0xFF) * colorT)
      const b = Math.floor((sandDark & 0xFF) * (1 - colorT) + (sandMid & 0xFF) * colorT)
      const layerColor = (r << 16) | (g << 8) | b

      this.moundGraphics.ellipse(moundX, layerY, layerWidth, layerHeight)
      this.moundGraphics.fill(layerColor)
    }

    // Layer 3: Top highlight (dome peak)
    const highlightWidth = moundWidth * 0.4
    const highlightHeight = moundHeight * 0.15
    this.moundGraphics.ellipse(moundX, moundTopY + moundHeight * 0.25, highlightWidth, highlightHeight)
    this.moundGraphics.fill(sandLight)

    // Add sand texture grains for larger mounds
    if (level >= 2) {
      const grainCount = Math.min(level * 3, 40)
      for (let i = 0; i < grainCount; i++) {
        // Distribute grains across the mound surface
        const angle = Math.random() * Math.PI  // Top half only
        const radiusX = Math.random() * moundWidth * 0.85
        const radiusY = Math.random() * moundHeight * 0.6
        const grainX = moundX + (Math.random() - 0.5) * radiusX * 1.5
        const grainY = moundBaseY - radiusY * Math.sin(angle) - moundHeight * 0.1
        const grainSize = 1 + Math.random() * 2

        // Random sand grain colors
        const grainColors = [sandLight, sandMid, sandDark, 0xC9B896]
        const grainColor = grainColors[Math.floor(Math.random() * grainColors.length)]

        this.moundGraphics.circle(grainX, grainY, grainSize)
        this.moundGraphics.fill(grainColor)
      }
    }

    // Entrance hole dimensions (defined early for ridge calculations)
    const holeWidth = 9 + level * 0.35   // Wider for more oval shape
    const holeHeight = 3 + level * 0.08  // Shorter height for oval
    const holeY = moundTopY + moundHeight * 0.25  // Closer to top

    // Add shadow arc lines for larger mounds (3D depth effect)
    if (level >= 5) {
      const ridgeCount = Math.min(Math.floor(level / 5), 4)  // Max 4 shadow lines

      for (let i = 0; i < ridgeCount; i++) {
        // Position arcs down the mound (extend further down for low ridge)
        const t = (i + 1) / (ridgeCount + 1)
        const arcY = holeY + (moundBaseY - holeY) * t * 0.85

        // Calculate the dome width at this Y position
        const arcLayerT = (moundBaseY - arcY) / (moundBaseY - moundTopY)
        const arcWidth = moundWidth * (1 - arcLayerT * 0.5) * 0.88

        // Draw a downward-curving arc (semicircle) for 3D shadow effect
        const arcDepth = 6 + (1 - arcLayerT) * 4  // How much the arc curves down

        this.moundGraphics.moveTo(moundX - arcWidth, arcY)
        this.moundGraphics.quadraticCurveTo(moundX, arcY + arcDepth, moundX + arcWidth, arcY)
        this.moundGraphics.stroke({ width: 1.5, color: sandDarker })
      }
    }

    // Entrance hole with depth effect - positioned near top of mound

    // Brown outer rim (dirt/earth around entrance)
    const rimColor = 0x5D4037  // Dark brown
    const rimColorLight = 0x6D4C41  // Lighter brown
    this.moundGraphics.ellipse(moundX, holeY, holeWidth * 1.5, holeHeight * 1.5)
    this.moundGraphics.fill(rimColorLight)
    this.moundGraphics.ellipse(moundX, holeY + 1, holeWidth * 1.35, holeHeight * 1.35)
    this.moundGraphics.fill(rimColor)

    // Hole shadow (darker, slightly offset)
    this.moundGraphics.ellipse(moundX, holeY + 1, holeWidth * 1.1, holeHeight * 1.1)
    this.moundGraphics.fill(0x1A1512)

    // Main hole
    this.moundGraphics.ellipse(moundX, holeY, holeWidth, holeHeight)
    this.moundGraphics.fill(0x2D2520)

    // Hole inner depth
    this.moundGraphics.ellipse(moundX, holeY - 1, holeWidth * 0.7, holeHeight * 0.6)
    this.moundGraphics.fill(0x0D0A08)
  }

  // Seeded random for consistent tunnel generation
  private seededRandom(): number {
    this.tunnelSeed = (this.tunnelSeed * 1103515245 + 12345) & 0x7fffffff
    return this.tunnelSeed / 0x7fffffff
  }

  // Generate unique node ID
  private generateNodeId(): string {
    return `node_${this.nodeIdCounter++}`
  }

  // Generate unique edge ID
  private generateEdgeId(): string {
    return `edge_${this.edgeIdCounter++}`
  }

  // Create a new node
  private createNode(x: number, y: number, type: TunnelNodeType, buildingType?: BuildingId): TunnelNode {
    const id = this.generateNodeId()
    const node: TunnelNode = {
      id,
      x,
      y,
      type,
      buildingType,
      maxConnections: NODE_CONNECTION_LIMITS[type],
      connections: [],
      depth: type === 'queen' ? 0 : (type === 'surface' ? 1 : 999)
    }
    this.tunnelNodes.set(id, node)
    return node
  }

  // Create an edge between two nodes
  private createEdge(fromNode: TunnelNode, toNode: TunnelNode): TunnelEdge | null {
    // Check if both nodes have available connections
    if (fromNode.connections.length >= fromNode.maxConnections ||
        toNode.connections.length >= toNode.maxConnections) {
      return null
    }

    // Check if edge already exists
    if (fromNode.connections.includes(toNode.id)) {
      return null
    }

    const id = this.generateEdgeId()
    const width = getTunnelWidth(Math.min(fromNode.depth, toNode.depth))

    const edge: TunnelEdge = {
      id,
      fromId: fromNode.id,
      toId: toNode.id,
      width
    }

    // Update connections
    fromNode.connections.push(toNode.id)
    toNode.connections.push(fromNode.id)

    // Update depth for the "to" node
    toNode.depth = Math.min(toNode.depth, fromNode.depth + 1)

    this.tunnelEdges.set(id, edge)
    return edge
  }

  // Check if a line segment intersects with any existing tunnel edge (excluding endpoint connections)
  private wouldIntersectExistingTunnels(x1: number, y1: number, x2: number, y2: number, excludeNodeIds: string[] = []): boolean {
    for (const edge of this.tunnelEdges.values()) {
      // Skip if this edge connects to one of the excluded nodes
      if (excludeNodeIds.includes(edge.fromId) || excludeNodeIds.includes(edge.toId)) {
        continue
      }

      const fromNode = this.tunnelNodes.get(edge.fromId)
      const toNode = this.tunnelNodes.get(edge.toId)
      if (!fromNode || !toNode) continue

      if (this.lineSegmentsIntersect(x1, y1, x2, y2, fromNode.x, fromNode.y, toNode.x, toNode.y)) {
        return true
      }
    }
    return false
  }

  // Check if two line segments intersect (not at endpoints)
  private lineSegmentsIntersect(ax1: number, ay1: number, ax2: number, ay2: number,
                                 bx1: number, by1: number, bx2: number, by2: number): boolean {
    const d1 = this.crossProduct(bx2 - bx1, by2 - by1, ax1 - bx1, ay1 - by1)
    const d2 = this.crossProduct(bx2 - bx1, by2 - by1, ax2 - bx1, ay2 - by1)
    const d3 = this.crossProduct(ax2 - ax1, ay2 - ay1, bx1 - ax1, by1 - ay1)
    const d4 = this.crossProduct(ax2 - ax1, ay2 - ay1, bx2 - ax1, by2 - ay1)

    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
      return true
    }
    return false
  }

  private crossProduct(ax: number, ay: number, bx: number, by: number): number {
    return ax * by - ay * bx
  }

  // Check if a point is too close to existing nodes
  private isTooCloseToExistingNodes(x: number, y: number, excludeNodeId?: string): boolean {
    for (const node of this.tunnelNodes.values()) {
      if (excludeNodeId && node.id === excludeNodeId) continue
      const dx = node.x - x
      const dy = node.y - y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < MIN_NODE_DISTANCE) {
        return true
      }
    }
    return false
  }

  // Find nodes with available connections
  private findNodesWithAvailableConnections(excludeTypes: TunnelNodeType[] = []): TunnelNode[] {
    const available: TunnelNode[] = []
    for (const node of this.tunnelNodes.values()) {
      if (excludeTypes.includes(node.type)) continue
      if (node.connections.length < node.maxConnections) {
        available.push(node)
      }
    }
    return available
  }

  // Initialize the base tunnel network (always present)
  private initBaseTunnels(): void {
    const centerX = this.width / 2
    const surfaceY = 63
    const queenY = this.height / 2

    // Create queen node
    const queenNode = this.createNode(centerX, queenY, 'queen')

    // Create surface node
    const surfaceNode = this.createNode(centerX, surfaceY, 'surface')

    // Connect surface to queen via a junction
    const mainJunction = this.createNode(centerX, queenY - 60, 'junction')
    mainJunction.depth = 1

    this.createEdge(surfaceNode, mainJunction)
    this.createEdge(mainJunction, queenNode)
  }

  // Get a random tunnel length type
  private getRandomTunnelLength(): TunnelLengthType {
    const types: TunnelLengthType[] = ['short', 'medium', 'long']
    return types[Math.floor(this.seededRandom() * types.length)]
  }

  // Add a new tunnel branch from an available node with specified length
  private addTunnelBranch(lengthType?: TunnelLengthType): boolean {
    const centerX = this.width / 2
    const centerY = this.height / 2

    // Find nodes with available connections (exclude surface)
    const availableNodes = this.findNodesWithAvailableConnections(['surface'])
    if (availableNodes.length === 0) return false

    // Sort by depth and pick one (prefer shallower nodes for more organic growth)
    availableNodes.sort((a, b) => a.depth - b.depth)

    // Weight selection toward shallower nodes
    const weightedIndex = Math.floor(Math.pow(this.seededRandom(), 1.5) * availableNodes.length)
    const parentNode = availableNodes[Math.min(weightedIndex, availableNodes.length - 1)]

    // Try multiple times to find a valid position
    const maxAttempts = 15
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      // Determine direction - generally outward from center, with randomness
      const dirFromCenter = Math.atan2(parentNode.y - centerY, parentNode.x - centerX)

      // More randomness for nodes farther from center
      const angleVariation = Math.PI * 0.6 + parentNode.depth * 0.1
      const randomAngle = (this.seededRandom() - 0.5) * angleVariation

      // Bias angle outward from center
      let angle = dirFromCenter + randomAngle

      // If parent is close to center (queen), allow any direction downward
      const distFromCenter = Math.sqrt(
        Math.pow(parentNode.x - centerX, 2) + Math.pow(parentNode.y - centerY, 2)
      )
      if (distFromCenter < 80) {
        angle = Math.PI * 0.5 + (this.seededRandom() - 0.5) * Math.PI * 0.8  // Mostly downward
      }

      // Use specified length type or random, with slight variation
      const actualLengthType = lengthType || this.getRandomTunnelLength()
      const tunnelConfig = TUNNEL_LENGTHS[actualLengthType]
      const variation = 0.8 + this.seededRandom() * 0.4  // 80% to 120% of base length
      const length = tunnelConfig.length * variation

      // Calculate endpoint
      let endX = parentNode.x + Math.cos(angle) * length
      let endY = parentNode.y + Math.sin(angle) * length

      // Keep tunnels within bounds
      const margin = 60
      endX = Math.max(margin, Math.min(this.width - margin, endX))
      endY = Math.max(100, Math.min(this.height - margin, endY))  // Stay underground

      // Check constraints
      if (this.isTooCloseToExistingNodes(endX, endY)) {
        continue  // Try again
      }

      if (this.wouldIntersectExistingTunnels(parentNode.x, parentNode.y, endX, endY, [parentNode.id])) {
        continue  // Try again
      }

      // Valid position found - check if we should connect to an existing node instead
      // 10% chance to create a tunnel that connects two existing nodes
      const connectToExisting = this.seededRandom() < 0.10
      let targetNode: TunnelNode | null = null

      if (connectToExisting) {
        // Find a nearby existing node that:
        // 1. Is not the parent node
        // 2. Has available connections
        // 3. Is within reasonable distance
        // 4. Connecting to it wouldn't intersect other tunnels
        targetNode = this.findConnectableNode(parentNode, endX, endY)
      }

      if (targetNode) {
        // Connect to existing node instead of creating a new one
        if (!this.wouldIntersectExistingTunnels(parentNode.x, parentNode.y, targetNode.x, targetNode.y, [parentNode.id, targetNode.id])) {
          this.createEdge(parentNode, targetNode)
          this.pendingDirtStorageBonus += tunnelConfig.dirtStorage
          return true
        }
      }

      // Create new junction node (normal case)
      const newNode = this.createNode(endX, endY, 'junction')
      this.createEdge(parentNode, newNode)

      // Update tunnel locations for ant pathfinding
      this.tunnelLocations.push({ x: endX, y: endY })

      // Add dirt storage bonus based on tunnel length
      this.pendingDirtStorageBonus += tunnelConfig.dirtStorage

      return true
    }

    return false  // Could not find valid position
  }

  // Find an existing node that could be connected to from a parent node
  private findConnectableNode(parentNode: TunnelNode, targetX: number, targetY: number): TunnelNode | null {
    const maxConnectDistance = 150  // Maximum distance for connection
    const minConnectDistance = 50   // Minimum distance to avoid tiny tunnels

    let bestNode: TunnelNode | null = null
    let bestDistance = Infinity

    for (const node of this.tunnelNodes.values()) {
      // Skip the parent node
      if (node.id === parentNode.id) continue

      // Skip if already connected to parent
      if (parentNode.connections.includes(node.id)) continue

      // Skip if no available connections
      if (node.connections.length >= node.maxConnections) continue

      // Skip surface node
      if (node.type === 'surface') continue

      // Calculate distance from parent to this node
      const dx = node.x - parentNode.x
      const dy = node.y - parentNode.y
      const dist = Math.sqrt(dx * dx + dy * dy)

      // Check distance constraints
      if (dist < minConnectDistance || dist > maxConnectDistance) continue

      // Prefer nodes closer to the original target position
      const distToTarget = Math.sqrt(
        Math.pow(node.x - targetX, 2) + Math.pow(node.y - targetY, 2)
      )

      if (distToTarget < bestDistance) {
        bestDistance = distToTarget
        bestNode = node
      }
    }

    return bestNode
  }

  private drawTunnels(): void {
    if (!this.tunnelLayer) return

    this.tunnelLayer.clear()

    // Draw all tunnel edges
    for (const edge of this.tunnelEdges.values()) {
      const fromNode = this.tunnelNodes.get(edge.fromId)
      const toNode = this.tunnelNodes.get(edge.toId)
      if (!fromNode || !toNode) continue

      this.drawTunnel(fromNode.x, fromNode.y, toNode.x, toNode.y, edge.width)
    }
  }

  // Generate consistent "random" offset based on coordinates (deterministic)
  private getTunnelWobble(x1: number, y1: number, x2: number, y2: number, seed: number): number {
    const hash = Math.sin(x1 * 12.9898 + y1 * 78.233 + x2 * 43.332 + y2 * 93.112 + seed) * 43758.5453
    return (hash - Math.floor(hash)) * 2 - 1  // Returns -1 to 1
  }

  private drawTunnel(x1: number, y1: number, x2: number, y2: number, width: number): void {
    if (!this.tunnelLayer) return

    // Calculate tunnel length and perpendicular direction for wobble
    const dx = x2 - x1
    const dy = y2 - y1
    const length = Math.sqrt(dx * dx + dy * dy)

    // Perpendicular vector (normalized)
    const px = -dy / length
    const py = dx / length

    // Wobble amount based on tunnel length (longer tunnels can wobble more)
    const wobbleAmount = Math.min(length * 0.15, 12)

    // Get deterministic wobble values for control points
    const wobble1 = this.getTunnelWobble(x1, y1, x2, y2, 1) * wobbleAmount
    const wobble2 = this.getTunnelWobble(x1, y1, x2, y2, 2) * wobbleAmount

    // Control points at 1/3 and 2/3 along the tunnel, offset perpendicular
    const cp1x = x1 + dx * 0.33 + px * wobble1
    const cp1y = y1 + dy * 0.33 + py * wobble1
    const cp2x = x1 + dx * 0.66 + px * wobble2
    const cp2y = y1 + dy * 0.66 + py * wobble2

    // Draw organic tunnel with bezier curves (3 layers for depth)
    // Outer edge (darkest - rocky wall)
    this.tunnelLayer.moveTo(x1, y1)
    this.tunnelLayer.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2)
    this.tunnelLayer.stroke({ width: width + 6, color: 0x2D1F1A, cap: 'round' })

    // Middle layer (tunnel wall)
    this.tunnelLayer.moveTo(x1, y1)
    this.tunnelLayer.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2)
    this.tunnelLayer.stroke({ width: width + 2, color: 0x3E2723, cap: 'round' })

    // Main tunnel floor
    this.tunnelLayer.moveTo(x1, y1)
    this.tunnelLayer.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2)
    this.tunnelLayer.stroke({ width: width - 2, color: 0x5D4037, cap: 'round' })

    // Inner highlight (packed dirt floor)
    this.tunnelLayer.moveTo(x1, y1)
    this.tunnelLayer.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2)
    this.tunnelLayer.stroke({ width: width - 8, color: 0x6D4C41, cap: 'round' })

    // Add occasional root/rock details for longer tunnels
    if (length > 60) {
      const midX = x1 + dx * 0.5 + px * wobble1 * 0.5
      const midY = y1 + dy * 0.5 + py * wobble1 * 0.5
      const rootWobble = this.getTunnelWobble(x1, y1, x2, y2, 3)

      if (rootWobble > 0.3) {
        // Small root or rock protrusion
        this.tunnelLayer.circle(midX + px * (width * 0.3), midY + py * (width * 0.3), 3)
        this.tunnelLayer.fill(0x4E342E)
      }
    }
  }

  // Draw organic cave shape path
  private drawCavePath(g: Graphics, w: number, h: number, inset: number = 0): void {
    const cx = w / 2
    const cy = h / 2

    // Create organic cave shape with bezier curves
    // Start at top center
    g.moveTo(cx + inset * 0.5, inset + 2)

    // Top right curve (with bumps)
    g.bezierCurveTo(
      cx + (w * 0.25) - inset, inset,
      w - inset - 5, cy * 0.3 + inset,
      w - inset - 3, cy * 0.5
    )

    // Right side (irregular)
    g.bezierCurveTo(
      w - inset + 2, cy * 0.7,
      w - inset - 1, cy * 1.2,
      w - inset - 4, cy * 1.4
    )

    // Bottom right curve
    g.bezierCurveTo(
      w - inset - 2, h - inset - 8,
      w * 0.7 - inset, h - inset - 2,
      cx + 5, h - inset - 3
    )

    // Bottom curve (with dip)
    g.bezierCurveTo(
      cx - 5, h - inset + 1,
      w * 0.3 + inset, h - inset - 1,
      inset + 6, h - inset - 5
    )

    // Left side bottom
    g.bezierCurveTo(
      inset + 2, cy * 1.3,
      inset - 1, cy * 1.1,
      inset + 3, cy
    )

    // Left side top
    g.bezierCurveTo(
      inset + 1, cy * 0.6,
      inset + 4, cy * 0.3,
      inset + 8, inset + 5
    )

    // Top left back to start
    g.bezierCurveTo(
      w * 0.25 + inset, inset + 1,
      cx - 10, inset - 1,
      cx + inset * 0.5, inset + 2
    )
  }

  // Base cavern background for underground chambers
  private drawCavernBackground(g: Graphics, w: number, h: number): void {
    // Outer rocky edge (darkest)
    this.drawCavePath(g, w, h, -4)
    g.fill(0x2D1F1A)

    // Rocky wall layer
    this.drawCavePath(g, w, h, 0)
    g.fill(0x3E2723)

    // Main chamber wall
    this.drawCavePath(g, w, h, 4)
    g.fill(0x5D4037)

    // Inner cave floor (lighter)
    this.drawCavePath(g, w, h, 8)
    g.fill(0x6D4C41)

    // Floor highlight
    this.drawCavePath(g, w, h, 12)
    g.fill(0x7D5C51)

    // Add some rocky texture bumps on the walls
    const bumpColor = 0x4E342E
    g.circle(8, h * 0.3, 3)
    g.fill(bumpColor)
    g.circle(5, h * 0.6, 4)
    g.fill(bumpColor)
    g.circle(w - 7, h * 0.4, 3)
    g.fill(bumpColor)
    g.circle(w - 9, h * 0.7, 4)
    g.fill(bumpColor)
    g.circle(w * 0.3, 6, 3)
    g.fill(bumpColor)
    g.circle(w * 0.7, 5, 2)
    g.fill(bumpColor)

    // Ceiling shadow for depth
    g.moveTo(15, 12)
    g.bezierCurveTo(w * 0.3, 8, w * 0.7, 10, w - 15, 11)
    g.bezierCurveTo(w * 0.6, 16, w * 0.4, 14, 15, 12)
    g.fill({ color: 0x3E2723, alpha: 0.4 })
  }

  // Queen's Chamber - Royal throne room
  private createQueenChamber(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Royal carpet (red)
    g.roundRect(w/2 - 15, 15, 30, h - 25, 3)
    g.fill(0x8B0000)
    g.roundRect(w/2 - 13, 17, 26, h - 29, 2)
    g.fill(0xA52A2A)

    // Throne/nest at back
    g.ellipse(w/2, 25, 18, 10)
    g.fill(0xDAA520)
    g.ellipse(w/2, 25, 14, 7)
    g.fill(0xFFD700)

    // Crown decoration above throne
    g.moveTo(w/2 - 8, 12)
    g.lineTo(w/2 - 5, 18)
    g.lineTo(w/2, 14)
    g.lineTo(w/2 + 5, 18)
    g.lineTo(w/2 + 8, 12)
    g.stroke({ width: 2, color: 0xFFD700 })

    // Small decorative pillars
    g.rect(12, 20, 4, 20)
    g.fill(0x8B7355)
    g.rect(w - 16, 20, 4, 20)
    g.fill(0x8B7355)

    container.addChild(g)
  }

  // Food Chamber - Pantry with shelves and food
  private createFoodChamber(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Left shelf
    g.rect(8, 15, 18, 4)
    g.fill(0x8B4513)
    g.rect(8, 28, 18, 4)
    g.fill(0x8B4513)

    // Right shelf
    g.rect(w - 26, 15, 18, 4)
    g.fill(0x8B4513)
    g.rect(w - 26, 28, 18, 4)
    g.fill(0x8B4513)

    // Food items on shelves (crumbs, jars)
    // Left shelf items
    g.circle(12, 12, 3)
    g.fill(0xF5DEB3) // crumb
    g.circle(20, 13, 2)
    g.fill(0xDEB887) // crumb
    g.rect(14, 24, 4, 5)
    g.fill(0x4682B4) // jar
    g.rect(20, 25, 3, 4)
    g.fill(0x8FBC8F) // jar

    // Right shelf items
    g.circle(w - 22, 12, 3)
    g.fill(0xF5DEB3)
    g.circle(w - 14, 13, 2)
    g.fill(0xFFE4B5)
    g.rect(w - 20, 24, 4, 5)
    g.fill(0xCD853F) // barrel
    g.rect(w - 14, 25, 3, 4)
    g.fill(0xD2691E)

    // Center storage crate
    g.rect(w/2 - 8, h - 22, 16, 12)
    g.fill(0x8B4513)
    g.moveTo(w/2 - 8, h - 16)
    g.lineTo(w/2 + 8, h - 16)
    g.stroke({ width: 1, color: 0x654321 })

    container.addChild(g)
  }

  // Water Reservoir - Underground pool
  private createWaterReservoir(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Water pool
    g.ellipse(w/2, h/2 + 5, w/2 - 12, h/2 - 15)
    g.fill(0x1E90FF)
    g.ellipse(w/2, h/2 + 3, w/2 - 15, h/2 - 18)
    g.fill(0x4169E1)

    // Water shine/reflection
    g.ellipse(w/2 - 8, h/2, 6, 3)
    g.fill({ color: 0x87CEEB, alpha: 0.5 })

    // Dripping stalactites
    g.moveTo(15, 8)
    g.lineTo(15, 16)
    g.lineTo(13, 8)
    g.fill(0x696969)

    g.moveTo(w - 15, 8)
    g.lineTo(w - 15, 14)
    g.lineTo(w - 17, 8)
    g.fill(0x696969)

    // Water drop
    g.circle(15, 19, 2)
    g.fill(0x87CEEB)

    // Stone edge around pool
    g.ellipse(w/2, h/2 + 5, w/2 - 10, h/2 - 13)
    g.stroke({ width: 3, color: 0x555555 })

    container.addChild(g)
  }

  // Worker Quarters - Dormitory with beds
  private createWorkerQuarters(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Bunk bed left
    g.rect(8, 12, 16, 8)
    g.fill(0x8B4513)
    g.rect(9, 13, 14, 6)
    g.fill(0xD2B48C) // bedding
    g.rect(8, 24, 16, 8)
    g.fill(0x8B4513)
    g.rect(9, 25, 14, 6)
    g.fill(0xDEB887)

    // Bunk bed right
    g.rect(w - 24, 12, 16, 8)
    g.fill(0x8B4513)
    g.rect(w - 23, 13, 14, 6)
    g.fill(0xD2B48C)
    g.rect(w - 24, 24, 16, 8)
    g.fill(0x8B4513)
    g.rect(w - 23, 25, 14, 6)
    g.fill(0xDEB887)

    // Small lantern in center
    g.rect(w/2 - 2, 10, 4, 6)
    g.fill(0xFFD700)
    g.circle(w/2, 9, 3)
    g.fill({ color: 0xFFA500, alpha: 0.6 })

    // Small rug
    g.ellipse(w/2, h - 15, 10, 5)
    g.fill(0x8B0000)

    container.addChild(g)
  }

  // Nursery - Baby care center with cradles
  private createNursery(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Warm amber tint to floor
    g.roundRect(6, 6, w - 12, h - 12, 8)
    g.fill({ color: 0xFFE4B5, alpha: 0.3 })

    // Cradles (oval bassinets)
    // Left cradle
    g.ellipse(18, 22, 10, 6)
    g.fill(0xDEB887)
    g.ellipse(18, 22, 8, 4)
    g.fill(0xFFF8DC) // cream bedding
    g.ellipse(18, 21, 3, 2)
    g.fill(0xFFE4E1) // tiny larva

    // Right cradle
    g.ellipse(w - 18, 22, 10, 6)
    g.fill(0xDEB887)
    g.ellipse(w - 18, 22, 8, 4)
    g.fill(0xFFF8DC)
    g.ellipse(w - 18, 21, 3, 2)
    g.fill(0xFFE4E1)

    // Center cradle
    g.ellipse(w/2, 28, 12, 7)
    g.fill(0xDEB887)
    g.ellipse(w/2, 28, 10, 5)
    g.fill(0xFFF8DC)
    g.ellipse(w/2, 27, 4, 2)
    g.fill(0xFFE4E1)

    // Mobile hanging decoration
    g.moveTo(w/2, 8)
    g.lineTo(w/2, 14)
    g.stroke({ width: 1, color: 0x8B4513 })
    g.circle(w/2 - 6, 16, 2)
    g.fill(0xFF69B4)
    g.circle(w/2 + 6, 16, 2)
    g.fill(0x87CEEB)
    g.circle(w/2, 18, 2)
    g.fill(0x98FB98)

    container.addChild(g)
  }

  // Soldier Barracks - Military training hall
  private createSoldierBarracks(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Weapon rack on left wall
    g.rect(8, 12, 4, 25)
    g.fill(0x8B4513)
    // Spears
    g.moveTo(10, 10)
    g.lineTo(10, 35)
    g.stroke({ width: 2, color: 0x4A4A4A })
    g.moveTo(8, 10)
    g.lineTo(10, 6)
    g.lineTo(12, 10)
    g.fill(0x708090)

    // Shield on right wall
    g.ellipse(w - 16, 20, 8, 10)
    g.fill(0x8B0000)
    g.ellipse(w - 16, 20, 6, 8)
    g.stroke({ width: 2, color: 0xFFD700 })
    g.circle(w - 16, 20, 3)
    g.fill(0xFFD700)

    // Training dummy in center
    g.rect(w/2 - 2, 18, 4, 18)
    g.fill(0xD2B48C)
    g.circle(w/2, 14, 5)
    g.fill(0xD2B48C)
    g.stroke({ width: 1, color: 0x8B4513 })

    // Crossed swords decoration
    g.moveTo(w/2 - 12, h - 18)
    g.lineTo(w/2 + 12, h - 8)
    g.moveTo(w/2 + 12, h - 18)
    g.lineTo(w/2 - 12, h - 8)
    g.stroke({ width: 2, color: 0x708090 })

    container.addChild(g)
  }

  // Foraging Station - Expedition base camp
  private createForagingStation(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Map on wall
    g.rect(w/2 - 12, 10, 24, 16)
    g.fill(0xF5DEB3)
    g.rect(w/2 - 10, 12, 20, 12)
    g.fill(0xFAEBD7)
    // Map markings
    g.moveTo(w/2 - 6, 16)
    g.lineTo(w/2 + 8, 20)
    g.stroke({ width: 1, color: 0x8B4513 })
    g.circle(w/2 + 6, 18, 2)
    g.fill(0xFF0000)

    // Backpack left
    g.roundRect(10, h - 22, 12, 14, 3)
    g.fill(0x556B2F)
    g.rect(12, h - 20, 8, 2)
    g.fill(0x6B8E23)

    // Supply crate right
    g.rect(w - 24, h - 20, 14, 12)
    g.fill(0x8B4513)
    g.moveTo(w - 24, h - 14)
    g.lineTo(w - 10, h - 14)
    g.stroke({ width: 1, color: 0x654321 })

    // Rope coil
    g.circle(w/2, h - 14, 6)
    g.stroke({ width: 3, color: 0xD2691E })
    g.circle(w/2, h - 14, 3)
    g.fill(0x6D4C41)

    container.addChild(g)
  }

  // Queen's Royal Chamber - Fancy extension
  private createQueensRoyalChamber(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Golden floor trim
    g.roundRect(6, h - 12, w - 12, 4, 2)
    g.fill(0xDAA520)

    // Royal bed
    g.roundRect(w/2 - 18, 14, 36, 22, 4)
    g.fill(0x4B0082) // purple
    g.roundRect(w/2 - 16, 16, 32, 18, 3)
    g.fill(0x8B008B)
    // Pillows
    g.ellipse(w/2 - 8, 20, 5, 3)
    g.fill(0xFFD700)
    g.ellipse(w/2 + 8, 20, 5, 3)
    g.fill(0xFFD700)

    // Canopy posts
    g.rect(w/2 - 20, 10, 3, 28)
    g.fill(0xDAA520)
    g.rect(w/2 + 17, 10, 3, 28)
    g.fill(0xDAA520)

    // Treasure chest
    g.roundRect(10, h - 22, 14, 10, 2)
    g.fill(0x8B4513)
    g.roundRect(10, h - 24, 14, 4, 2)
    g.fill(0xDAA520)

    container.addChild(g)
  }

  // Trash Heap - Waste processing area
  private createTrashHeap(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Main garbage pile
    g.ellipse(w/2, h/2 + 5, 20, 12)
    g.fill(0x556B2F)
    g.ellipse(w/2 - 5, h/2 + 2, 12, 8)
    g.fill(0x6B8E23)
    g.ellipse(w/2 + 8, h/2 + 8, 10, 6)
    g.fill(0x4A5D23)

    // Random debris
    g.circle(w/2 - 10, h/2, 3)
    g.fill(0x8B4513)
    g.circle(w/2 + 5, h/2 - 3, 2)
    g.fill(0xA0522D)
    g.rect(w/2 + 10, h/2 + 2, 4, 4)
    g.fill(0x696969)

    // Compost bin
    g.rect(8, 15, 12, 18)
    g.fill(0x2F4F4F)
    g.rect(9, 16, 10, 2)
    g.fill(0x3D5C5C)

    // Recycling area sign
    g.rect(w - 20, 12, 12, 8)
    g.fill(0x228B22)

    container.addChild(g)
  }

  // The First Mound - Grand monument
  private createMonument(container: Container, w: number, h: number): void {
    const g = new Graphics()
    this.drawCavernBackground(g, w, h)

    // Pedestal base
    g.rect(w/2 - 25, h - 18, 50, 10)
    g.fill(0x808080)
    g.rect(w/2 - 22, h - 20, 44, 4)
    g.fill(0x696969)

    // Statue of ant (simplified)
    g.ellipse(w/2, h - 35, 10, 6) // abdomen
    g.fill(0xDAA520)
    g.ellipse(w/2 - 8, h - 38, 6, 4) // thorax
    g.fill(0xDAA520)
    g.circle(w/2 - 14, h - 40, 4) // head
    g.fill(0xDAA520)

    // Crown on statue
    g.moveTo(w/2 - 18, h - 44)
    g.lineTo(w/2 - 16, h - 48)
    g.lineTo(w/2 - 14, h - 45)
    g.lineTo(w/2 - 12, h - 48)
    g.lineTo(w/2 - 10, h - 44)
    g.fill(0xFFD700)

    // Decorative pillars
    g.rect(12, 15, 6, h - 30)
    g.fill(0x808080)
    g.rect(w - 18, 15, 6, h - 30)
    g.fill(0x808080)

    // Plaque
    g.rect(w/2 - 15, h - 12, 30, 6)
    g.fill(0xFFD700)

    container.addChild(g)
  }

  // Surface building: Scout Outpost - Watchtower
  private createScoutOutpost(container: Container, w: number, h: number): void {
    const g = new Graphics()

    // Ground/grass base
    g.rect(0, h - 8, w, 8)
    g.fill(0x228B22)

    // Tower base (wooden)
    g.rect(w/2 - 10, h - 35, 20, 27)
    g.fill(0x8B4513)
    g.rect(w/2 - 8, h - 33, 16, 23)
    g.fill(0xA0522D)

    // Platform
    g.rect(w/2 - 16, h - 40, 32, 6)
    g.fill(0x8B4513)
    g.rect(w/2 - 14, h - 38, 28, 2)
    g.fill(0xD2691E)

    // Railing posts
    g.rect(w/2 - 14, h - 50, 3, 12)
    g.fill(0x8B4513)
    g.rect(w/2 + 11, h - 50, 3, 12)
    g.fill(0x8B4513)

    // Railing
    g.moveTo(w/2 - 14, h - 48)
    g.lineTo(w/2 + 14, h - 48)
    g.stroke({ width: 2, color: 0x8B4513 })

    // Roof
    g.moveTo(w/2 - 18, h - 50)
    g.lineTo(w/2, h - 62)
    g.lineTo(w/2 + 18, h - 50)
    g.fill(0x654321)

    // Telescope
    g.rect(w/2 + 4, h - 55, 10, 3)
    g.fill(0x4169E1)
    g.circle(w/2 + 14, h - 53.5, 2)
    g.fill(0x87CEEB)

    // Flag
    g.rect(w/2 - 1, h - 70, 2, 20)
    g.fill(0x8B4513)
    g.moveTo(w/2 + 1, h - 70)
    g.lineTo(w/2 + 12, h - 66)
    g.lineTo(w/2 + 1, h - 62)
    g.fill(0xFF4500)

    // Ladder
    g.rect(w/2 + 10, h - 32, 2, 24)
    g.fill(0x8B4513)
    g.rect(w/2 + 16, h - 32, 2, 24)
    g.fill(0x8B4513)
    for (let i = 0; i < 5; i++) {
      g.rect(w/2 + 10, h - 30 + i * 5, 8, 2)
      g.fill(0xA0522D)
    }

    container.addChild(g)
  }

  // Surface building: Guard Post - Defensive fortification
  private createGuardPost(container: Container, w: number, h: number): void {
    const g = new Graphics()

    // Ground base
    g.rect(0, h - 8, w, 8)
    g.fill(0x228B22)

    // Sandbag wall
    for (let i = 0; i < 3; i++) {
      g.ellipse(8 + i * 10, h - 12, 6, 4)
      g.fill(0xD2B48C)
    }
    for (let i = 0; i < 2; i++) {
      g.ellipse(13 + i * 10, h - 18, 6, 4)
      g.fill(0xC4A67A)
    }

    // Guard booth
    g.rect(w/2 - 12, h - 38, 24, 30)
    g.fill(0x696969)
    g.rect(w/2 - 10, h - 36, 20, 26)
    g.fill(0x808080)

    // Window/opening
    g.rect(w/2 - 6, h - 32, 12, 10)
    g.fill(0x2F2F2F)

    // Roof
    g.rect(w/2 - 14, h - 42, 28, 5)
    g.fill(0x505050)

    // Warning sign
    g.moveTo(w - 18, h - 30)
    g.lineTo(w - 12, h - 40)
    g.lineTo(w - 6, h - 30)
    g.fill(0xFFD700)
    g.moveTo(w - 12, h - 37)
    g.lineTo(w - 12, h - 33)
    g.stroke({ width: 2, color: 0x000000 })
    g.circle(w - 12, h - 32, 1)
    g.fill(0x000000)

    // Barrier poles
    g.rect(6, h - 25, 3, 17)
    g.fill(0xFF0000)
    g.rect(6, h - 25, 3, 4)
    g.fill(0xFFFFFF)
    g.rect(6, h - 17, 3, 4)
    g.fill(0xFFFFFF)

    container.addChild(g)
  }

  private createChamber(x: number, y: number, w: number, h: number, type: BuildingId | 'queen', instanceIndex: number): void {
    if (!this.chamberLayer) return

    const container = new Container()
    container.position.set(x, y)

    // Create themed graphics based on building type
    switch (type) {
      case 'queen':
        this.createQueenChamber(container, w, h)
        break
      case 'foodChamber':
        this.createFoodChamber(container, w, h)
        break
      case 'waterReservoir':
        this.createWaterReservoir(container, w, h)
        break
      case 'workerQuarters':
        this.createWorkerQuarters(container, w, h)
        break
      case 'nursery':
        this.createNursery(container, w, h)
        break
      case 'soldierBarracks':
        this.createSoldierBarracks(container, w, h)
        break
      case 'foragingStation':
        this.createForagingStation(container, w, h)
        break
      case 'queensChamber':
        this.createQueensRoyalChamber(container, w, h)
        break
      case 'trashHeap':
        this.createTrashHeap(container, w, h)
        break
      case 'theFirstMound':
        this.createMonument(container, w, h)
        break
      default:
        // Fallback to basic chamber
        const g = new Graphics()
        this.drawCavernBackground(g, w, h)
        container.addChild(g)
    }

    // Add label
    const labelStyle = new TextStyle({
      fontSize: 9,
      fill: 0xFFFFFF,
      fontFamily: 'Arial',
      fontWeight: 'bold',
      dropShadow: {
        alpha: 0.8,
        angle: Math.PI / 4,
        blur: 2,
        distance: 1,
      },
    })

    const baseLabel = this.getChamberLabel(type)
    const labelText = instanceIndex > 0 ? `${baseLabel} ${instanceIndex + 1}` : baseLabel
    const label = new Text({ text: labelText, style: labelStyle })
    label.anchor.set(0.5)
    label.position.set(w / 2, h - 8)
    container.addChild(label)

    this.chamberLayer.addChild(container)
    this.chambers.push({ x, y, width: w, height: h, type, container, instanceIndex })
  }

  // Create surface building (Scout Outpost, Guard Post)
  private createSurfaceBuilding(x: number, y: number, w: number, h: number, type: BuildingId, instanceIndex: number): void {
    if (!this.surfaceLayer) return

    const container = new Container()
    container.position.set(x, y)

    switch (type) {
      case 'scoutOutpost':
        this.createScoutOutpost(container, w, h)
        break
      case 'guardPost':
        this.createGuardPost(container, w, h)
        break
    }

    // Add label
    const labelStyle = new TextStyle({
      fontSize: 9,
      fill: 0xFFFFFF,
      fontFamily: 'Arial',
      fontWeight: 'bold',
      dropShadow: {
        alpha: 0.9,
        angle: Math.PI / 4,
        blur: 2,
        distance: 1,
      },
    })

    const baseLabel = this.getChamberLabel(type)
    const labelText = instanceIndex > 0 ? `${baseLabel} ${instanceIndex + 1}` : baseLabel
    const label = new Text({ text: labelText, style: labelStyle })
    label.anchor.set(0.5)
    label.position.set(w / 2, h - 3)
    container.addChild(label)

    this.surfaceLayer.addChild(container)
    this.chambers.push({ x, y, width: w, height: h, type, container, instanceIndex })
  }

  private getChamberLabel(type: BuildingId | 'queen'): string {
    switch (type) {
      case 'queen': return "Queen's Chamber"
      case 'foodChamber': return 'Food Storage'
      case 'waterReservoir': return 'Water Reserve'
      case 'workerQuarters': return 'Quarters'
      // New Era 1 buildings
      case 'nursery': return 'Nursery'
      case 'queensChamber': return 'Royal Chamber'
      case 'soldierBarracks': return 'Barracks'
      case 'guardPost': return 'Guard Post'
      case 'foragingStation': return 'Foraging'
      case 'scoutOutpost': return 'Scout Post'
      case 'trashHeap': return 'Trash Heap'
      case 'theFirstMound': return 'Monument'
      default: return ''
    }
  }

  private createAntGraphics(antType: AntId): Container {
    const container = new Container()
    const visuals = ANT_VISUALS[antType]

    // Ant body parts
    const body = new Graphics()

    // Head scale modifier (soldiers have bigger heads)
    const headScale = visuals.headScale || 1.0
    const legLength = visuals.legLength || 1.0

    // Draw wings first (behind body) for drones
    if (visuals.hasWings) {
      const wings = new Graphics()
      // Left wing
      wings.ellipse(-2, -6, 8, 3)
      wings.fill({ color: 0xE8E8E8, alpha: 0.5 })
      wings.stroke({ width: 0.5, color: 0xCCCCCC })
      // Right wing
      wings.ellipse(-2, 6, 8, 3)
      wings.fill({ color: 0xE8E8E8, alpha: 0.5 })
      wings.stroke({ width: 0.5, color: 0xCCCCCC })
      container.addChild(wings)
    }

    // Abdomen (back) - queen has larger abdomen
    const abdomenWidth = antType === 'queen' ? 8 : 6
    const abdomenHeight = antType === 'queen' ? 5 : 4
    body.ellipse(8, 0, abdomenWidth, abdomenHeight)
    body.fill(visuals.abdomenColor)

    // Add stripes for queen abdomen
    if (antType === 'queen') {
      body.moveTo(5, -3)
      body.lineTo(5, 3)
      body.moveTo(8, -4)
      body.lineTo(8, 4)
      body.moveTo(11, -3)
      body.lineTo(11, 3)
      body.stroke({ width: 1, color: 0x996B10 })
    }

    // Thorax (middle)
    body.ellipse(0, 0, 4, 3)
    body.fill(visuals.thoraxColor)

    // Head - scale affects size
    const headX = -7 * headScale
    const headWidth = 4 * headScale
    const headHeight = 3 * headScale
    body.ellipse(headX, 0, headWidth, headHeight)
    body.fill(visuals.headColor)

    // Mandibles for soldiers (larger jaws)
    if (antType === 'soldier') {
      body.moveTo(headX - headWidth, -2)
      body.lineTo(headX - headWidth - 4, -1)
      body.lineTo(headX - headWidth - 3, 0)
      body.moveTo(headX - headWidth, 2)
      body.lineTo(headX - headWidth - 4, 1)
      body.lineTo(headX - headWidth - 3, 0)
      body.stroke({ width: 1.5, color: visuals.headColor })
    }

    // Eyes
    const eyeX = headX - headWidth * 0.5
    body.circle(eyeX, -1.5, 1)
    body.circle(eyeX, 1.5, 1)
    body.fill(visuals.eyeColor)

    // Antennae - scouts have longer antennae
    const antennaLength = antType === 'scout' ? 6 : 4
    body.moveTo(headX - headWidth * 0.7, -2)
    body.lineTo(headX - headWidth * 0.7 - antennaLength, -6)
    body.moveTo(headX - headWidth * 0.7, 2)
    body.lineTo(headX - headWidth * 0.7 + antennaLength, 6)
    body.stroke({ width: 1, color: visuals.headColor })

    // Legs (3 pairs) - length varies by type
    const legPositions = [-2, 0, 2]
    const baseLegExtend = 4 * legLength
    const baseLegTip = 5 * legLength
    for (const lx of legPositions) {
      // Top legs
      body.moveTo(lx, -3)
      body.lineTo(lx - 2, -3 - baseLegExtend)
      body.lineTo(lx - 4, -4 - baseLegTip)
      // Bottom legs
      body.moveTo(lx, 3)
      body.lineTo(lx - 2, 3 + baseLegExtend)
      body.lineTo(lx - 4, 4 + baseLegTip)
      body.stroke({ width: 1, color: visuals.headColor })
    }

    container.addChild(body)
    return container
  }

  // ==================== ENEMY GRAPHICS ====================

  private createEnemyGraphics(type: EnemyType): Container {
    const container = new Container()
    const visuals = ENEMY_VISUALS[type]
    const body = new Graphics()

    switch (type) {
      case 'rivalAnt':
        this.drawRivalAnt(body, visuals)
        break
      case 'beetle':
        this.drawBeetle(body, visuals)
        break
      case 'grasshopper':
        this.drawGrasshopper(body, visuals)
        break
      case 'spider':
        this.drawSpider(body, visuals)
        break
    }

    container.addChild(body)
    container.scale.set(visuals.scale)
    return container
  }

  private drawRivalAnt(g: Graphics, visuals: typeof ENEMY_VISUALS.rivalAnt): void {
    // Abdomen (larger, more menacing)
    g.ellipse(8, 0, 7, 5)
    g.fill(visuals.primaryColor)

    // Thorax
    g.ellipse(0, 0, 4, 3)
    g.fill(visuals.secondaryColor)

    // Head with larger mandibles (aggressive)
    g.ellipse(-8, 0, 5, 4)
    g.fill(visuals.primaryColor)

    // Large mandibles (crossed for aggression)
    g.moveTo(-12, -3)
    g.lineTo(-18, -1)
    g.lineTo(-15, 1)
    g.stroke({ width: 2, color: visuals.secondaryColor })
    g.moveTo(-12, 3)
    g.lineTo(-18, 1)
    g.lineTo(-15, -1)
    g.stroke({ width: 2, color: visuals.secondaryColor })

    // Hostile yellow eyes (larger)
    g.circle(-10, -2, 1.5)
    g.circle(-10, 2, 1.5)
    g.fill(visuals.eyeColor)

    // Antennae (more aggressive angle)
    g.moveTo(-11, -3)
    g.lineTo(-16, -8)
    g.moveTo(-11, 3)
    g.lineTo(-16, 8)
    g.stroke({ width: 1, color: visuals.secondaryColor })

    // Legs (6) - slightly longer
    for (const lx of [-3, 0, 3]) {
      g.moveTo(lx, -3)
      g.lineTo(lx - 2, -8)
      g.lineTo(lx - 5, -10)
      g.moveTo(lx, 3)
      g.lineTo(lx - 2, 8)
      g.lineTo(lx - 5, 10)
      g.stroke({ width: 1.5, color: visuals.secondaryColor })
    }
  }

  private drawBeetle(g: Graphics, visuals: typeof ENEMY_VISUALS.beetle): void {
    // Armored shell (elytra) - main body, large oval
    g.ellipse(6, 0, 14, 10)
    g.fill(visuals.primaryColor)

    // Shell shine/highlight
    g.ellipse(2, -3, 6, 3)
    g.fill({ color: 0x4A2A1A, alpha: 0.5 })

    // Shell line down center
    g.moveTo(-6, 0)
    g.lineTo(18, 0)
    g.stroke({ width: 2, color: visuals.secondaryColor })

    // Head (tucked under shell)
    g.ellipse(-12, 0, 6, 5)
    g.fill(visuals.secondaryColor)

    // Large mandibles (pincer-like)
    g.moveTo(-17, -4)
    g.lineTo(-26, -2)
    g.lineTo(-22, 0)
    g.stroke({ width: 4, color: 0x1A0D08 })
    g.moveTo(-17, 4)
    g.lineTo(-26, 2)
    g.lineTo(-22, 0)
    g.stroke({ width: 4, color: 0x1A0D08 })

    // Small eyes
    g.circle(-14, -3, 1.5)
    g.circle(-14, 3, 1.5)
    g.fill(visuals.eyeColor)

    // Short antennae
    g.moveTo(-16, -4)
    g.lineTo(-20, -8)
    g.moveTo(-16, 4)
    g.lineTo(-20, 8)
    g.stroke({ width: 1.5, color: visuals.secondaryColor })

    // Chunky legs (6)
    for (const lx of [-4, 4, 10]) {
      g.moveTo(lx, -9)
      g.lineTo(lx - 2, -16)
      g.lineTo(lx - 5, -18)
      g.moveTo(lx, 9)
      g.lineTo(lx - 2, 16)
      g.lineTo(lx - 5, 18)
      g.stroke({ width: 3, color: visuals.secondaryColor })
    }
  }

  private drawGrasshopper(g: Graphics, visuals: typeof ENEMY_VISUALS.grasshopper): void {
    // Long abdomen
    g.ellipse(12, 0, 16, 6)
    g.fill(visuals.primaryColor)

    // Abdomen segments
    for (let i = 0; i < 4; i++) {
      g.moveTo(4 + i * 6, -5)
      g.lineTo(4 + i * 6, 5)
      g.stroke({ width: 1, color: visuals.secondaryColor, alpha: 0.5 })
    }

    // Thorax
    g.ellipse(-6, 0, 7, 6)
    g.fill(visuals.secondaryColor)

    // Head (angled forward/up)
    g.ellipse(-16, -3, 6, 5)
    g.fill(visuals.primaryColor)

    // Large compound eyes
    g.circle(-18, -6, 3)
    g.circle(-14, -2, 2.5)
    g.fill(visuals.eyeColor)

    // Long antennae
    g.moveTo(-20, -6)
    g.lineTo(-35, -15)
    g.stroke({ width: 1, color: visuals.secondaryColor })

    // Folded wings
    g.moveTo(-2, -5)
    g.lineTo(24, -7)
    g.lineTo(26, -5)
    g.lineTo(24, -4)
    g.lineTo(-2, -4)
    g.closePath()
    g.fill({ color: visuals.secondaryColor, alpha: 0.4 })

    // Large powerful hind legs (distinctive grasshopper feature)
    // Femur (thick upper leg)
    g.moveTo(8, -6)
    g.lineTo(16, -18)
    g.stroke({ width: 5, color: visuals.primaryColor })
    // Tibia (thin lower leg)
    g.moveTo(16, -18)
    g.lineTo(24, -8)
    g.stroke({ width: 3, color: visuals.secondaryColor })
    // Tarsus (foot)
    g.moveTo(24, -8)
    g.lineTo(28, -5)
    g.stroke({ width: 2, color: visuals.secondaryColor })

    // Other hind leg
    g.moveTo(8, 6)
    g.lineTo(16, 18)
    g.stroke({ width: 5, color: visuals.primaryColor })
    g.moveTo(16, 18)
    g.lineTo(24, 8)
    g.stroke({ width: 3, color: visuals.secondaryColor })
    g.moveTo(24, 8)
    g.lineTo(28, 5)
    g.stroke({ width: 2, color: visuals.secondaryColor })

    // Front and middle legs (smaller)
    for (const lx of [-10, -4]) {
      g.moveTo(lx, -6)
      g.lineTo(lx - 3, -12)
      g.lineTo(lx - 6, -14)
      g.moveTo(lx, 6)
      g.lineTo(lx - 3, 12)
      g.lineTo(lx - 6, 14)
      g.stroke({ width: 2, color: visuals.secondaryColor })
    }
  }

  private drawSpider(g: Graphics, visuals: typeof ENEMY_VISUALS.spider): void {
    // Large bulbous abdomen
    g.ellipse(14, 0, 12, 10)
    g.fill(visuals.primaryColor)

    // Abdomen markings (optional pattern)
    g.ellipse(10, 0, 4, 3)
    g.fill({ color: 0x4A4A4A, alpha: 0.3 })

    // Cephalothorax (head+thorax fused)
    g.ellipse(-6, 0, 10, 8)
    g.fill(visuals.secondaryColor)

    // Multiple eyes (8 in characteristic spider pattern)
    // Main eyes (larger, front-facing)
    g.circle(-12, -3, 2)
    g.circle(-12, 3, 2)
    g.fill(visuals.eyeColor)
    // Secondary eyes (smaller, around head)
    g.circle(-10, -6, 1.2)
    g.circle(-10, 6, 1.2)
    g.circle(-14, -5, 1)
    g.circle(-14, 5, 1)
    g.circle(-13, 0, 1)
    g.circle(-11, 0, 0.8)
    g.fill(visuals.eyeColor)

    // Fangs (chelicerae) - menacing
    g.moveTo(-15, -3)
    g.lineTo(-20, -1)
    g.lineTo(-18, 2)
    g.stroke({ width: 3, color: 0x000000 })
    g.moveTo(-15, 3)
    g.lineTo(-20, 1)
    g.lineTo(-18, -2)
    g.stroke({ width: 3, color: 0x000000 })

    // 8 legs (4 pairs) - characteristic spider spread
    const legConfigs = [
      { startX: -8, startY: -7, angle: -25, length: 22 },
      { startX: -4, startY: -7, angle: -50, length: 26 },
      { startX: 0, startY: -7, angle: -70, length: 24 },
      { startX: 4, startY: -7, angle: -85, length: 20 },
    ]

    for (const leg of legConfigs) {
      const rad = (leg.angle * Math.PI) / 180
      // First segment (coxa + femur)
      const midX = leg.startX + Math.cos(rad) * leg.length * 0.5
      const midY = leg.startY + Math.sin(rad) * leg.length * 0.5 - 4
      // Second segment (tibia + tarsus)
      const endX = leg.startX + Math.cos(rad) * leg.length
      const endY = leg.startY + Math.sin(rad) * leg.length + 2

      // Top leg
      g.moveTo(leg.startX, leg.startY)
      g.lineTo(midX, midY)
      g.lineTo(endX, endY)
      g.stroke({ width: 2.5, color: visuals.primaryColor })

      // Bottom leg (mirrored)
      g.moveTo(leg.startX, -leg.startY)
      g.lineTo(midX, -midY)
      g.lineTo(endX, -endY)
      g.stroke({ width: 2.5, color: visuals.primaryColor })
    }
  }

  // Create desaturated corpse graphics
  private createCorpseGraphics(type: EnemyType): Container {
    const container = new Container()
    const visuals = ENEMY_VISUALS[type]

    // Desaturate colors for dead appearance
    const deadPrimary = this.desaturateColor(visuals.primaryColor, 0.6)
    const deadSecondary = this.desaturateColor(visuals.secondaryColor, 0.6)

    const deadVisuals = {
      ...visuals,
      primaryColor: deadPrimary,
      secondaryColor: deadSecondary,
      eyeColor: 0x333333  // Dead gray eyes
    }

    const body = new Graphics()

    switch (type) {
      case 'rivalAnt':
        this.drawRivalAnt(body, deadVisuals as typeof ENEMY_VISUALS.rivalAnt)
        break
      case 'beetle':
        this.drawBeetle(body, deadVisuals as typeof ENEMY_VISUALS.beetle)
        break
      case 'grasshopper':
        this.drawGrasshopper(body, deadVisuals as typeof ENEMY_VISUALS.grasshopper)
        break
      case 'spider':
        this.drawSpider(body, deadVisuals as typeof ENEMY_VISUALS.spider)
        break
    }

    container.addChild(body)
    container.scale.set(visuals.scale)
    container.alpha = 0.8  // Slightly faded
    return container
  }

  // Desaturate a color by blending with gray
  private desaturateColor(color: number, amount: number): number {
    const r = (color >> 16) & 0xFF
    const g = (color >> 8) & 0xFF
    const b = color & 0xFF

    const gray = Math.floor((r + g + b) / 3)

    const newR = Math.floor(r + (gray - r) * amount)
    const newG = Math.floor(g + (gray - g) * amount)
    const newB = Math.floor(b + (gray - b) * amount)

    return (newR << 16) | (newG << 8) | newB
  }

  updateAnts(antCounts: Partial<Record<AntId, number>>): void {
    if (!this.initialized || !this.antLayer) return

    // Count current ants by type
    const currentCounts: Record<AntId, number> = {
      queen: 0, worker: 0, soldier: 0, forager: 0, nurse: 0, scout: 0, drone: 0
    }
    for (const ant of this.ants) {
      currentCounts[ant.antType]++
    }

    // Add or remove ants for each type
    const antTypes: AntId[] = ['queen', 'worker', 'soldier', 'forager', 'nurse', 'scout', 'drone']

    for (const antType of antTypes) {
      const targetCount = antCounts[antType] || 0
      const currentCount = currentCounts[antType]

      // Add ants if needed
      if (targetCount > currentCount) {
        for (let i = currentCount; i < targetCount; i++) {
          this.addAnt(antType)
        }
      }

      // Remove ants if needed
      if (targetCount < currentCount) {
        let toRemove = currentCount - targetCount
        // Remove from the end, matching the type
        for (let i = this.ants.length - 1; i >= 0 && toRemove > 0; i--) {
          if (this.ants[i].antType === antType) {
            const ant = this.ants.splice(i, 1)[0]
            this.antLayer.removeChild(ant.container)
            ant.container.destroy()
            toRemove--
          }
        }
      }
    }

    // Reassign tasks after count changes
    this.reassignAntTasks()
  }

  private addAnt(antType: AntId = 'worker'): void {
    if (!this.antLayer) return

    const visuals = ANT_VISUALS[antType]
    const container = this.createAntGraphics(antType)
    container.scale.set(visuals.scale)

    // Start ants at the queen node
    const queenNode = this.getQueenNode()
    const startX = queenNode ? queenNode.x : this.width / 2
    const startY = queenNode ? queenNode.y : this.height / 2

    container.position.set(startX, startY)
    this.antLayer.addChild(container)

    this.ants.push({
      x: startX,
      y: startY,
      container,
      direction: Math.random() > 0.5 ? 1 : -1,
      legPhase: Math.random() * Math.PI * 2,
      task: 'idle',
      state: 'at_node',
      waitTime: Math.random() * 2,  // Stagger initial movement
      antType,
      currentNodeId: queenNode?.id || null,
      targetNodeId: null,
      path: [],
      pathIndex: 0,
      edgeProgress: 0,
      surfaceTargetX: 0,
      surfaceExploreTime: 0
    })
  }

  // Get the queen node
  private getQueenNode(): TunnelNode | null {
    for (const node of this.tunnelNodes.values()) {
      if (node.type === 'queen') return node
    }
    return null
  }

  // Find path between two nodes using BFS
  private findPath(fromNodeId: string, toNodeId: string): string[] {
    if (fromNodeId === toNodeId) return [fromNodeId]

    const visited = new Set<string>()
    const queue: { nodeId: string; path: string[] }[] = [{ nodeId: fromNodeId, path: [fromNodeId] }]

    while (queue.length > 0) {
      const current = queue.shift()!
      if (current.nodeId === toNodeId) {
        return current.path
      }

      if (visited.has(current.nodeId)) continue
      visited.add(current.nodeId)

      const node = this.tunnelNodes.get(current.nodeId)
      if (!node) continue

      for (const neighborId of node.connections) {
        if (!visited.has(neighborId)) {
          queue.push({
            nodeId: neighborId,
            path: [...current.path, neighborId]
          })
        }
      }
    }

    return []  // No path found
  }

  // Get a random node for idle wandering
  private getRandomNode(): TunnelNode | null {
    const nodes = Array.from(this.tunnelNodes.values())
    if (nodes.length === 0) return null
    return nodes[Math.floor(Math.random() * nodes.length)]
  }

  // Get a random underground node (excludes surface) for indoor ants
  private getRandomUndergroundNode(): TunnelNode | null {
    const nodes = Array.from(this.tunnelNodes.values()).filter(n => n.type !== 'surface')
    if (nodes.length === 0) return null
    return nodes[Math.floor(Math.random() * nodes.length)]
  }

  // Get the surface node
  private getSurfaceNode(): TunnelNode | null {
    for (const node of this.tunnelNodes.values()) {
      if (node.type === 'surface') return node
    }
    return null
  }

  // Get a random indoor building node (for nurses moving between chambers)
  private getRandomIndoorBuilding(): TunnelNode | null {
    const indoorBuildings: BuildingId[] = [
      'foodChamber', 'waterReservoir', 'workerQuarters', 'nursery',
      'queensChamber', 'soldierBarracks'
    ]
    const nodes = Array.from(this.tunnelNodes.values()).filter(
      n => n.type === 'building' && n.buildingType && indoorBuildings.includes(n.buildingType)
    )
    if (nodes.length === 0) return null
    return nodes[Math.floor(Math.random() * nodes.length)]
  }

  // Get a building node of a specific type
  private getBuildingNode(buildingType: BuildingId): TunnelNode | null {
    for (const node of this.tunnelNodes.values()) {
      if (node.type === 'building' && node.buildingType === buildingType) {
        return node
      }
    }
    return null
  }

  // Get destination based on ant type
  private getDestinationForAntType(ant: Ant): TunnelNode | null {
    const currentNode = ant.currentNodeId ? this.tunnelNodes.get(ant.currentNodeId) : null

    switch (ant.antType) {
      case 'queen': {
        // Queens stay in the queen's chamber area - very limited movement
        const queenNode = this.getQueenNode()
        const queensChamber = this.getBuildingNode('queensChamber')

        if (currentNode?.type === 'queen') {
          // At queen node - rarely wander to queen's chamber or nearby junction
          const roll = Math.random()
          if (roll < 0.15 && queensChamber) {
            // 15% chance to visit queen's chamber if it exists
            return queensChamber
          }
          if (roll < 0.25 && queenNode) {
            // 10% chance to wander to an adjacent node briefly
            const adjacentNodes = queenNode.connections
              .map(id => this.tunnelNodes.get(id))
              .filter(n => n && n.type !== 'surface') as TunnelNode[]
            if (adjacentNodes.length > 0) {
              return adjacentNodes[Math.floor(Math.random() * adjacentNodes.length)]
            }
          }
          // 75% of the time, stay put
          return null
        }

        if (currentNode?.buildingType === 'queensChamber') {
          // At queen's chamber, return to main queen node
          return queenNode
        }

        // From anywhere else (adjacent junction), return to queen node
        return queenNode
      }

      case 'drone': {
        // Drones stay near queen's chamber
        const queenNode = this.getQueenNode()
        const queensChamber = this.getBuildingNode('queensChamber')
        if (currentNode?.type === 'queen') {
          // At queen, maybe go to queen's chamber if it exists
          return queensChamber || queenNode
        }
        if (currentNode?.buildingType === 'queensChamber') {
          // At queen's chamber, go back to queen
          return queenNode
        }
        // Otherwise head to queen area
        return Math.random() > 0.5 ? queenNode : (queensChamber || queenNode)
      }

      case 'nurse': {
        // Nurses move between nursery, queen's chamber, and indoor buildings
        // Never go to surface
        const nursery = this.getBuildingNode('nursery')
        const queenNode = this.getQueenNode()
        const queensChamber = this.getBuildingNode('queensChamber')

        // If at nursery, go to queen area or another indoor building
        if (currentNode?.buildingType === 'nursery') {
          const roll = Math.random()
          if (roll < 0.4) return queenNode
          if (roll < 0.6 && queensChamber) return queensChamber
          return this.getRandomIndoorBuilding() || queenNode
        }

        // If at queen area, go to nursery or indoor building
        if (currentNode?.type === 'queen' || currentNode?.buildingType === 'queensChamber') {
          if (nursery && Math.random() < 0.6) return nursery
          return this.getRandomIndoorBuilding() || this.getRandomUndergroundNode()
        }

        // From other locations, head to nursery or queen
        if (nursery && Math.random() < 0.5) return nursery
        return Math.random() < 0.5 ? queenNode : this.getRandomIndoorBuilding()
      }

      case 'soldier': {
        // Soldiers patrol between guard post, surface, and tunnels
        const guardPost = this.getBuildingNode('guardPost')
        const surface = this.getSurfaceNode()
        const barracks = this.getBuildingNode('soldierBarracks')

        // If at surface, go to guard post or patrol tunnels
        if (currentNode?.type === 'surface') {
          if (guardPost && Math.random() < 0.5) return guardPost
          if (barracks && Math.random() < 0.3) return barracks
          return this.getRandomUndergroundNode()
        }

        // If at guard post or barracks, go to surface or patrol
        if (currentNode?.buildingType === 'guardPost' || currentNode?.buildingType === 'soldierBarracks') {
          if (surface && Math.random() < 0.4) return surface
          return this.getRandomNode()
        }

        // Otherwise, head to guard post, surface, or patrol
        const roll = Math.random()
        if (roll < 0.3 && surface) return surface
        if (roll < 0.5 && guardPost) return guardPost
        return this.getRandomNode()
      }

      case 'scout': {
        // Scouts primarily explore the surface area, skittering around
        const surface = this.getSurfaceNode()

        // If at surface, either explore the surface or go back to report
        if (currentNode?.type === 'surface') {
          // 85% chance to explore surface, 15% chance to return underground to report
          if (Math.random() < 0.85) {
            return null  // Signal to enter surface exploration mode
          }
          // Go back to report to queen
          return this.getQueenNode()
        }

        // If underground (reporting back), quickly return to surface
        if (surface) {
          return surface
        }

        // Fallback
        return this.getRandomNode()
      }

      case 'forager': {
        // Foragers go to surface and food-related buildings
        const surface = this.getSurfaceNode()
        const foodChamber = this.getBuildingNode('foodChamber')
        const foragingStation = this.getBuildingNode('foragingStation')

        // If at surface, return with food to storage
        if (currentNode?.type === 'surface') {
          if (foodChamber && Math.random() < 0.6) return foodChamber
          if (foragingStation && Math.random() < 0.5) return foragingStation
          return this.getRandomUndergroundNode()
        }

        // If at food storage, go back to surface to forage
        if (currentNode?.buildingType === 'foodChamber' ||
            currentNode?.buildingType === 'foragingStation') {
          if (surface && Math.random() < 0.7) return surface
          return this.getRandomNode()
        }

        // Otherwise head to surface or food buildings
        const roll = Math.random()
        if (roll < 0.5 && surface) return surface
        if (roll < 0.7 && foodChamber) return foodChamber
        if (foragingStation) return foragingStation
        return surface || this.getRandomNode()
      }

      case 'worker':
      default: {
        // Workers follow task-based behavior (existing logic)
        if (ant.task === 'idle') {
          return this.getRandomNode()
        }

        // If at surface or building, go back toward queen
        if (currentNode && (currentNode.type === 'surface' || currentNode.type === 'building')) {
          return this.getQueenNode()
        }

        // Go to task destination
        return this.getTargetNodeForTask(ant.task)
      }
    }
  }

  // Get the target node for a task - randomly selects from all matching buildings
  private getTargetNodeForTask(task: AntTask): TunnelNode | null {
    const matchingNodes: TunnelNode[] = []

    // Surface tasks go to surface node
    if (task === 'dirt' || task === 'sand') {
      for (const node of this.tunnelNodes.values()) {
        if (node.type === 'surface') matchingNodes.push(node)
      }
    }

    // Food tasks go to food chamber buildings
    if (task === 'crumbs') {
      for (const node of this.tunnelNodes.values()) {
        if (node.type === 'building' && node.buildingType === 'foodChamber') {
          matchingNodes.push(node)
        }
      }
    }

    // Water tasks go to water reservoir buildings
    if (task === 'water') {
      for (const node of this.tunnelNodes.values()) {
        if (node.type === 'building' && node.buildingType === 'waterReservoir') {
          matchingNodes.push(node)
        }
      }
    }

    // If we found matching nodes, randomly select one
    if (matchingNodes.length > 0) {
      return matchingNodes[Math.floor(Math.random() * matchingNodes.length)]
    }

    // Default to a random junction for wandering
    return this.getRandomNode()
  }

  // Update worker assignments and reassign ant tasks
  updateWorkerAssignments(assignments: WorkerAssignments): void {
    if (!this.initialized) return

    this.workerAssignments = { ...assignments }
    this.reassignAntTasks()
  }

  // Reassign tasks to ants based on current worker assignments
  private reassignAntTasks(): void {
    const tasks: AntTask[] = ['crumbs', 'dirt', 'water', 'sand', 'idle']
    let antIndex = 0

    for (const task of tasks) {
      const count = this.workerAssignments[task]
      for (let i = 0; i < count && antIndex < this.ants.length; i++) {
        const ant = this.ants[antIndex]
        if (ant.task !== task) {
          ant.task = task
          // Reset path when task changes - ant will pick new destination
          ant.path = []
          ant.pathIndex = 0
          ant.state = 'at_node'
          ant.waitTime = Math.random() * 1.5 // Stagger departures
        }
        antIndex++
      }
    }

    // Any remaining ants become idle
    while (antIndex < this.ants.length) {
      const ant = this.ants[antIndex]
      if (ant.task !== 'idle') {
        ant.task = 'idle'
        ant.path = []
        ant.pathIndex = 0
        ant.state = 'at_node'
      }
      antIndex++
    }
  }

  // Find a leaf node (junction with only 1 connection) to attach a building
  private findLeafNodeForBuilding(): TunnelNode | null {
    const leafNodes: TunnelNode[] = []

    for (const node of this.tunnelNodes.values()) {
      // Only junctions can become buildings
      if (node.type !== 'junction') continue
      // Must be a leaf node (only 1 connection = the parent)
      if (node.connections.length !== 1) continue

      leafNodes.push(node)
    }

    if (leafNodes.length === 0) return null

    // Prefer nodes further from center for variety
    const centerX = this.width / 2
    const centerY = this.height / 2

    leafNodes.sort((a, b) => {
      const distA = Math.sqrt(Math.pow(a.x - centerX, 2) + Math.pow(a.y - centerY, 2))
      const distB = Math.sqrt(Math.pow(b.x - centerX, 2) + Math.pow(b.y - centerY, 2))
      return distB - distA  // Further nodes first
    })

    // Return the furthest leaf node
    return leafNodes[0]
  }

  // Convert a junction node to a building node
  private convertNodeToBuilding(node: TunnelNode, buildingType: BuildingId): void {
    node.type = 'building'
    node.buildingType = buildingType
    node.maxConnections = NODE_CONNECTION_LIMITS.building  // Can now have 3 more children

    // Update tunnel locations
    this.tunnelLocations.push({ x: node.x, y: node.y })
  }

  updateBuildings(buildings: Record<BuildingId, { count: number }>): void {
    if (!this.initialized) return

    // Handle basicTunnel first - these create branching tunnel network
    // Each Basic Tunnel builds 2 random-length tunnels
    const tunnelData = buildings.basicTunnel
    if (tunnelData) {
      const currentTunnelCount = this.buildingCounts.basicTunnel || 0
      const newTunnelCount = tunnelData.count

      if (newTunnelCount > currentTunnelCount) {
        // Add new branching tunnels - 2 per Basic Tunnel built
        for (let i = currentTunnelCount; i < newTunnelCount; i++) {
          // Build 2 tunnels with random lengths - keep trying until both succeed
          let tunnelsBuilt = 0
          let attempts = 0
          const maxTotalAttempts = 50  // Safety limit

          while (tunnelsBuilt < 2 && attempts < maxTotalAttempts) {
            const lengthType = this.getRandomTunnelLength()
            if (this.addTunnelBranch(lengthType)) {
              tunnelsBuilt++
            }
            attempts++
          }
        }
        // Redraw the tunnel network
        this.drawTunnels()
        this.buildingCounts.basicTunnel = newTunnelCount
      }
    }

    // Building sizes - underground chambers
    const buildingSizes: Partial<Record<BuildingId, { w: number, h: number }>> = {
      foodChamber: { w: 65, h: 55 },
      waterReservoir: { w: 65, h: 55 },
      workerQuarters: { w: 60, h: 50 },
      // New Era 1 buildings
      nursery: { w: 70, h: 55 },
      queensChamber: { w: 80, h: 65 },
      soldierBarracks: { w: 75, h: 55 },
      foragingStation: { w: 65, h: 50 },
      trashHeap: { w: 55, h: 45 },
      theFirstMound: { w: 100, h: 80 }
    }

    // Surface building sizes
    const surfaceBuildingSizes: Partial<Record<BuildingId, { w: number, h: number }>> = {
      scoutOutpost: { w: 50, h: 75 },
      guardPost: { w: 50, h: 50 }
    }

    // Surface buildings that go above ground
    const surfaceBuildings: BuildingId[] = ['scoutOutpost', 'guardPost']

    for (const [buildingId, data] of Object.entries(buildings)) {
      const bid = buildingId as BuildingId

      // Skip tunnels - handled above
      if (bid === 'basicTunnel') continue

      const currentCount = this.buildingCounts[bid] || 0
      const newCount = data.count

      // Handle ant mound separately - it's a surface structure
      if (bid === 'antMound') {
        if (newCount !== currentCount) {
          this.drawMound(newCount)
          this.buildingCounts.antMound = newCount
        }
        continue
      }

      // Handle surface buildings (Scout Outpost, Guard Post)
      if (surfaceBuildings.includes(bid)) {
        if (newCount > currentCount) {
          const size = surfaceBuildingSizes[bid]
          if (!size) continue

          for (let i = currentCount; i < newCount; i++) {
            // Position surface buildings near the mound entrance
            const centerX = this.width / 2
            const grassY = 55

            // Place left or right of the mound
            let xPos: number
            if (bid === 'scoutOutpost') {
              // Scout outpost on the right
              xPos = centerX + 50 + i * 60
            } else {
              // Guard post on the left
              xPos = centerX - 90 - i * 60
            }

            this.createSurfaceBuilding(xPos, grassY - size.h + 8, size.w, size.h, bid, i)
          }

          this.buildingCounts[bid] = newCount
        }
        continue
      }

      // Add new underground buildings if count increased
      if (newCount > currentCount) {
        const size = buildingSizes[bid]
        if (!size) continue

        for (let i = currentCount; i < newCount; i++) {
          // Find a leaf node to attach this building
          const leafNode = this.findLeafNodeForBuilding()

          if (leafNode) {
            // Convert the junction to a building
            this.convertNodeToBuilding(leafNode, bid)

            // Create the chamber at the node's position
            const pos = {
              x: leafNode.x - size.w / 2,
              y: leafNode.y - size.h / 2,
              w: size.w,
              h: size.h
            }

            this.createChamber(pos.x, pos.y, pos.w, pos.h, bid, i)
          } else {
            // No leaf node available - need more tunnels first
            // Create at a default position as fallback
            const fallbackPos = this.getDefaultBuildingPosition(bid, i)
            this.createChamber(fallbackPos.x, fallbackPos.y, size.w, size.h, bid, i)
          }
        }

        // Redraw tunnels to show connections to new buildings
        this.drawTunnels()
        this.buildingCounts[bid] = newCount
      }
    }
  }

  // Get a default position for a building if no leaf node is available
  private getDefaultBuildingPosition(buildingId: BuildingId, index: number): { x: number, y: number } {
    const centerX = this.width / 2
    const centerY = this.height / 2

    switch (buildingId) {
      case 'foodChamber':
        return { x: centerX - 150, y: centerY - 30 + index * 70 }
      case 'waterReservoir':
        return { x: centerX + 85, y: centerY - 30 + index * 70 }
      case 'workerQuarters':
        return { x: centerX - 140 + index * 70, y: this.height / 3 - 25 }
      default:
        return { x: centerX, y: centerY }
    }
  }

  handleClick(x: number, y: number): { harvestedCorpse: boolean; resourceValue: number } {
    if (!this.initialized) return { harvestedCorpse: false, resourceValue: 0 }

    // Convert screen coordinates to world coordinates (accounting for zoom)
    const worldCoords = this.screenToWorld(x, y)

    // Check if click is on a corpse - harvest it entirely on click
    const clickedCorpse = this.getClickedCorpse(worldCoords.x, worldCoords.y)
    if (clickedCorpse) {
      const resourceValue = clickedCorpse.remainingValue
      this.removeCorpse(clickedCorpse)

      // Create extra particles at corpse location to show harvest
      for (let i = 0; i < 8; i++) {
        this.createParticle(clickedCorpse.x, clickedCorpse.y)
      }

      return { harvestedCorpse: true, resourceValue }
    }

    // Normal click particles (in world coordinates)
    for (let i = 0; i < CLICK_PARTICLE_COUNT; i++) {
      this.createParticle(worldCoords.x, worldCoords.y)
    }

    return { harvestedCorpse: false, resourceValue: 0 }
  }

  // Convert screen coordinates to world coordinates (accounting for zoom/pan)
  private screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    if (!this.worldContainer) {
      return { x: screenX, y: screenY }
    }

    // Account for world container position, pivot, and scale
    const pivotX = this.worldContainer.pivot.x
    const pivotY = this.worldContainer.pivot.y
    const posX = this.worldContainer.position.x
    const posY = this.worldContainer.position.y
    const scale = this.currentZoom

    const worldX = (screenX - posX) / scale + pivotX
    const worldY = (screenY - posY) / scale + pivotY

    return { x: worldX, y: worldY }
  }

  // Zoom methods
  zoom(delta: number, centerX?: number, centerY?: number): void {
    const oldZoom = this.targetZoom
    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.targetZoom + delta))

    // If center point provided, adjust position to zoom toward that point
    if (this.worldContainer && centerX !== undefined && centerY !== undefined) {
      const pivotX = this.worldContainer.pivot.x
      const pivotY = this.worldContainer.pivot.y

      // Calculate world position under cursor at old zoom
      const worldX = (centerX - this.worldContainer.position.x) / oldZoom + pivotX
      const worldY = (centerY - this.worldContainer.position.y) / oldZoom + pivotY

      // Adjust position to keep the point under cursor stationary at new zoom
      const newPosX = centerX - (worldX - pivotX) * this.targetZoom
      const newPosY = centerY - (worldY - pivotY) * this.targetZoom

      this.worldContainer.position.set(newPosX, newPosY)
    }
  }

  setZoom(zoomLevel: number): void {
    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoomLevel))
  }

  getZoom(): number {
    return this.currentZoom
  }

  getMinZoom(): number {
    return this.minZoom
  }

  getMaxZoom(): number {
    return this.maxZoom
  }

  // Pan methods
  startPan(screenX: number, screenY: number): void {
    if (!this.worldContainer) return
    this.isPanning = true
    this.panStartX = screenX
    this.panStartY = screenY
    this.panStartPosX = this.worldContainer.position.x
    this.panStartPosY = this.worldContainer.position.y
  }

  updatePan(screenX: number, screenY: number): void {
    if (!this.isPanning || !this.worldContainer) return

    const deltaX = screenX - this.panStartX
    const deltaY = screenY - this.panStartY

    this.worldContainer.position.set(
      this.panStartPosX + deltaX,
      this.panStartPosY + deltaY
    )
  }

  endPan(): void {
    this.isPanning = false
  }

  getIsPanning(): boolean {
    return this.isPanning
  }

  // Reset pan to center
  resetPan(): void {
    if (!this.worldContainer) return
    this.worldContainer.position.set(this.width / 2, this.height / 2)
  }

  // Check if a click position is on a corpse
  private getClickedCorpse(x: number, y: number): CorpseInstance | null {
    // Check corpses from front to back (last added = most visible)
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const corpse = this.corpses[i]
      const hitRadius = 25 * corpse.scale  // Hit area based on corpse size
      const dx = x - corpse.x
      const dy = y - corpse.y
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance <= hitRadius) {
        return corpse
      }
    }
    return null
  }

  private createParticle(x: number, y: number): void {
    if (!this.particleLayer) return

    const graphics = new Graphics()

    // Crumb-like particle
    const size = 2 + Math.random() * 3
    graphics.roundRect(-size/2, -size/2, size, size * 0.7, 1)
    graphics.fill(0xF5DEB3) // Wheat color

    // Add slight outline
    graphics.roundRect(-size/2, -size/2, size, size * 0.7, 1)
    graphics.stroke({ width: 0.5, color: 0xD4A574 })

    graphics.position.set(x, y)

    this.particleLayer.addChild(graphics)

    const angle = Math.random() * Math.PI * 2
    const speed = 80 + Math.random() * 60

    this.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 50,
      life: CLICK_PARTICLE_LIFETIME,
      graphics
    })
  }

  // Get wait time based on ant type and current location
  private getWaitTimeForAntType(ant: Ant): number {
    const currentNode = ant.currentNodeId ? this.tunnelNodes.get(ant.currentNodeId) : null

    switch (ant.antType) {
      case 'queen':
        // Queens rest for long periods, occasionally move within chamber
        return 5.0 + Math.random() * 10.0  // 5-15 seconds
      case 'drone':
        // Drones are lazy, rest often
        return 3.0 + Math.random() * 5.0   // 3-8 seconds
      case 'nurse':
        // Nurses are busy, short rests
        return 0.8 + Math.random() * 1.5   // 0.8-2.3 seconds
      case 'soldier':
        // Soldiers patrol steadily
        if (currentNode?.type === 'surface' || currentNode?.buildingType === 'guardPost') {
          return 2.0 + Math.random() * 2.0 // Guard positions longer
        }
        return 0.5 + Math.random() * 1.0
      case 'scout':
        // Scouts spend long time exploring at surface, quick when underground
        if (currentNode?.type === 'surface') {
          return 3.0 + Math.random() * 5.0  // 3-8 seconds exploring outside
        }
        return 0.3 + Math.random() * 0.5  // Quick when underground (just passing through)
      case 'forager':
        // Foragers rest briefly at destinations
        if (currentNode?.type === 'surface') {
          return 1.5 + Math.random() * 1.5 // Foraging takes time
        }
        return 0.5 + Math.random() * 1.0
      case 'worker':
      default:
        return 1.0 + Math.random() * 1.0
    }
  }

  // Start surface exploration for scouts
  private startSurfaceExploration(ant: Ant): void {
    const surfaceNode = this.getSurfaceNode()
    if (!surfaceNode) return

    // Scouts walk on the grass line (Y=55) rather than at the tunnel entrance
    const grassY = 55

    // Define exploration bounds (left and right of the mound entrance)
    const moundCenterX = this.width / 2
    const exploreMinX = 40  // Left boundary
    const exploreMaxX = this.width - 40  // Right boundary

    // Pick a random target X position on the surface
    // Bias slightly toward areas away from center (exploring outward)
    let targetX: number
    if (ant.x < moundCenterX) {
      // On left side, tend to go further left
      targetX = exploreMinX + Math.random() * (moundCenterX - exploreMinX)
    } else {
      // On right side, tend to go further right
      targetX = moundCenterX + Math.random() * (exploreMaxX - moundCenterX)
    }

    // Sometimes cross to the other side (30% chance)
    if (Math.random() < 0.3) {
      if (targetX < moundCenterX) {
        targetX = moundCenterX + Math.random() * (exploreMaxX - moundCenterX)
      } else {
        targetX = exploreMinX + Math.random() * (moundCenterX - exploreMinX)
      }
    }

    ant.surfaceTargetX = targetX
    ant.surfaceExploreTime = 4.0 + Math.random() * 6.0  // 4-10 seconds of exploration
    ant.state = 'surfaceExploring'
    ant.y = grassY  // Walk on grass line
  }

  // Handle scout exploring the surface
  private handleSurfaceExploring(ant: Ant, deltaSeconds: number): void {
    const surfaceNode = this.getSurfaceNode()
    if (!surfaceNode) {
      ant.state = 'at_node'
      return
    }

    // Scouts walk on the grass line
    const grassY = 55

    // Decrease exploration time
    ant.surfaceExploreTime -= deltaSeconds

    // Check if done exploring
    if (ant.surfaceExploreTime <= 0) {
      // Return to the surface node position (back to tunnel entrance)
      ant.x = surfaceNode.x
      ant.y = surfaceNode.y
      ant.container.position.set(ant.x, ant.y)
      ant.state = 'at_node'
      return
    }

    // Move toward target X
    const dx = ant.surfaceTargetX - ant.x
    const distance = Math.abs(dx)

    // Scout speed on surface (faster than underground, they're scurrying)
    const scoutSurfaceSpeed = ANT_SPEED * 1.3

    if (distance < 5) {
      // Reached target, pick a new one
      const moundCenterX = this.width / 2
      const exploreMinX = 40
      const exploreMaxX = this.width - 40

      // Ping-pong exploration pattern
      if (ant.x < moundCenterX) {
        ant.surfaceTargetX = moundCenterX + Math.random() * (exploreMaxX - moundCenterX - 40)
      } else {
        ant.surfaceTargetX = exploreMinX + Math.random() * (moundCenterX - exploreMinX - 40)
      }
    } else {
      // Move toward target
      const moveDir = dx > 0 ? 1 : -1
      const moveAmount = Math.min(distance, scoutSurfaceSpeed * deltaSeconds)
      ant.x += moveDir * moveAmount
      ant.direction = moveDir
    }

    // Keep on grass level
    ant.y = grassY

    // Update visual position
    ant.container.position.set(ant.x, ant.y)

    // Animate legs with more active movement
    ant.legPhase += deltaSeconds * 20  // Faster leg animation when scurrying

    // Set rotation based on direction (facing direction of travel)
    // Ant faces left by default, so add PI when going right
    const moveAngle = ant.direction > 0 ? 0 : Math.PI
    const legWobble = Math.sin(ant.legPhase) * 0.08  // More wobble for scurrying
    ant.container.rotation = moveAngle + legWobble

    // Apply correct scale
    const scale = ANT_VISUALS[ant.antType].scale
    ant.container.scale.set(scale, scale)
  }

  // Handle ant at a node - decide where to go next
  private handleAntAtNode(ant: Ant): void {
    // If we have a path and haven't finished it, continue
    if (ant.path.length > 0 && ant.pathIndex < ant.path.length - 1) {
      // Start traveling to next node in path
      ant.pathIndex++
      ant.targetNodeId = ant.path[ant.pathIndex]
      ant.edgeProgress = 0
      ant.state = 'traveling'
      return
    }

    // Get destination based on ant type
    const targetNode = this.getDestinationForAntType(ant)

    // If no target (e.g., queen staying put), wait at current location
    // Special case: scouts at surface enter surface exploration mode
    if (!targetNode || !ant.currentNodeId) {
      const currentNode = ant.currentNodeId ? this.tunnelNodes.get(ant.currentNodeId) : null
      if (ant.antType === 'scout' && currentNode?.type === 'surface') {
        // Scout at surface - enter surface exploration mode
        this.startSurfaceExploration(ant)
        return
      }
      ant.waitTime = this.getWaitTimeForAntType(ant)
      return
    }

    // Don't try to path to current location
    if (targetNode.id === ant.currentNodeId) {
      ant.waitTime = this.getWaitTimeForAntType(ant)
      return
    }

    // Find path to target
    const path = this.findPath(ant.currentNodeId, targetNode.id)
    if (path.length < 2) {
      // No path or already at destination
      ant.waitTime = this.getWaitTimeForAntType(ant)
      return
    }

    // Start following the path
    ant.path = path
    ant.pathIndex = 0
    ant.targetNodeId = path[1]
    ant.edgeProgress = 0
    ant.state = 'traveling'
  }

  // Handle ant traveling along an edge
  private handleAntTraveling(ant: Ant, deltaSeconds: number): void {
    if (!ant.currentNodeId || !ant.targetNodeId) {
      ant.state = 'at_node'
      return
    }

    const fromNode = this.tunnelNodes.get(ant.currentNodeId)
    const toNode = this.tunnelNodes.get(ant.targetNodeId)

    if (!fromNode || !toNode) {
      ant.state = 'at_node'
      return
    }

    // Calculate edge length
    const edgeDx = toNode.x - fromNode.x
    const edgeDy = toNode.y - fromNode.y
    const edgeLength = Math.sqrt(edgeDx * edgeDx + edgeDy * edgeDy)

    if (edgeLength < 1) {
      // Nodes are at same position
      ant.currentNodeId = ant.targetNodeId
      ant.state = 'at_node'
      return
    }

    // Move along edge
    const speed = ANT_SPEED * deltaSeconds
    const progressDelta = speed / edgeLength
    ant.edgeProgress += progressDelta

    if (ant.edgeProgress >= 1) {
      // Reached the target node
      ant.edgeProgress = 1
      ant.x = toNode.x
      ant.y = toNode.y
      ant.currentNodeId = ant.targetNodeId
      ant.container.position.set(ant.x, ant.y)

      // Check if we've reached the end of our path
      if (ant.pathIndex >= ant.path.length - 1) {
        // Arrived at final destination
        ant.state = 'working'
        ant.waitTime = 1.5 + Math.random() * 1.0  // Work for a bit
        ant.path = []
        ant.pathIndex = 0
      } else {
        // Continue to next node
        ant.state = 'at_node'
      }
    } else {
      // Interpolate position along edge
      ant.x = fromNode.x + edgeDx * ant.edgeProgress
      ant.y = fromNode.y + edgeDy * ant.edgeProgress
      ant.container.position.set(ant.x, ant.y)

      // Calculate angle of movement and rotate ant to face that direction
      // The ant sprite is drawn facing LEFT, so add PI to face movement direction
      const moveAngle = Math.atan2(edgeDy, edgeDx)

      // Animate legs with a small wobble added to base rotation
      ant.legPhase += deltaSeconds * 15
      const legWobble = Math.sin(ant.legPhase) * 0.05

      // Set rotation to face movement direction (add PI because ant faces left)
      ant.container.rotation = moveAngle + Math.PI + legWobble

      // Reset scale to correct value for this ant type (no horizontal flip needed, rotation handles direction)
      const scale = ANT_VISUALS[ant.antType].scale
      ant.container.scale.set(scale, scale)
    }
  }

  private update(deltaMs: number): void {
    const deltaSeconds = deltaMs / 1000

    // Smooth zoom interpolation
    if (this.worldContainer && Math.abs(this.currentZoom - this.targetZoom) > 0.001) {
      this.currentZoom += (this.targetZoom - this.currentZoom) * this.zoomSpeed
      this.worldContainer.scale.set(this.currentZoom)
    }

    // Update ants - they now follow tunnel paths
    for (const ant of this.ants) {
      // Handle waiting
      if (ant.waitTime > 0) {
        ant.waitTime -= deltaSeconds
        continue
      }

      switch (ant.state) {
        case 'at_node':
          // At a node - decide where to go next
          this.handleAntAtNode(ant)
          break

        case 'traveling':
          // Moving along an edge
          this.handleAntTraveling(ant, deltaSeconds)
          break

        case 'working':
          // Working at destination - switch back to at_node to pick next destination
          ant.state = 'at_node'
          break

        case 'surfaceExploring':
          // Scout exploring the surface
          this.handleSurfaceExploring(ant, deltaSeconds)
          break
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i]
      particle.life -= deltaMs
      particle.vy += 150 * deltaSeconds

      particle.x += particle.vx * deltaSeconds
      particle.y += particle.vy * deltaSeconds

      particle.graphics.position.set(particle.x, particle.y)
      particle.graphics.alpha = Math.max(0, particle.life / CLICK_PARTICLE_LIFETIME)
      particle.graphics.rotation += deltaSeconds * 3

      if (particle.life <= 0) {
        if (this.particleLayer) {
          this.particleLayer.removeChild(particle.graphics)
        }
        particle.graphics.destroy()
        this.particles.splice(i, 1)
      }
    }

    // Update enemies
    this.updateEnemies(deltaSeconds)
  }

  resize(width: number, height: number): void {
    if (!this.initialized || !this.app) return

    this.width = width
    this.height = height
    this.app.renderer.resize(width, height)

    // Would need to redraw everything for proper resize
    // For now, just update dimensions
  }

  // Reset the renderer state (called when game resets)
  reset(): void {
    if (!this.initialized) return

    // Clear ants
    for (const ant of this.ants) {
      if (this.antLayer) {
        this.antLayer.removeChild(ant.container)
      }
      ant.container.destroy()
    }
    this.ants = []

    // Clear particles
    for (const particle of this.particles) {
      if (this.particleLayer) {
        this.particleLayer.removeChild(particle.graphics)
      }
      particle.graphics.destroy()
    }
    this.particles = []

    // Clear chambers (except queen which we'll recreate)
    for (const chamber of this.chambers) {
      if (this.chamberLayer) {
        this.chamberLayer.removeChild(chamber.container)
      }
      chamber.container.destroy()
    }
    this.chambers = []

    // Reset tunnel network
    this.tunnelNodes.clear()
    this.tunnelEdges.clear()
    this.nodeIdCounter = 0
    this.edgeIdCounter = 0
    this.tunnelSeed = 12345  // Reset seed for consistent regeneration

    // Reset building counts
    this.buildingCounts = {
      basicTunnel: 0,
      foodChamber: 0,
      waterReservoir: 0,
      workerQuarters: 0,
      antMound: 0,
      nursery: 0,
      queensChamber: 0,
      soldierBarracks: 0,
      guardPost: 0,
      foragingStation: 0,
      scoutOutpost: 0,
      trashHeap: 0,
      theFirstMound: 0
    }

    // Reset mound to base size
    this.drawMound(0)

    // Reset worker assignments
    this.workerAssignments = {
      crumbs: 0,
      dirt: 0,
      water: 0,
      sand: 0,
      grassFibers: 0,
      idle: 0
    }

    // Clear tunnel locations
    this.tunnelLocations = []

    // Reinitialize base tunnels
    this.initBaseTunnels()
    this.drawTunnels()

    // Recreate queen's chamber
    this.createChamber(this.width / 2 - 50, this.height / 2 - 40, 100, 80, 'queen', 0)

    // Reset locations
    this.setupLocations()
  }

  destroy(): void {
    if (!this.initialized || !this.app) return

    this.app.destroy(true, { children: true, texture: true })
    this.initialized = false
    this.app = null
    this.ants = []
    this.particles = []
    this.chambers = []
  }

  getCanvas(): HTMLCanvasElement | null {
    return this.app?.canvas || null
  }

  // Get and reset the pending dirt storage bonus from newly built tunnels
  getPendingDirtStorageBonus(): number {
    const bonus = this.pendingDirtStorageBonus
    this.pendingDirtStorageBonus = 0
    return bonus
  }

  // ==================== ENEMY SYSTEM ====================

  // Spawn enemies when a raid is created
  spawnRaidEnemies(raidId: string, strength: number, enemyType: EnemyType, enemyCount: number): void {
    if (!this.initialized || !this.enemyLayer) return

    // Don't spawn if already handling this raid
    if (this.activeRaidId === raidId) return
    this.activeRaidId = raidId

    for (let i = 0; i < enemyCount; i++) {
      // Spawn off-screen on left or right
      const side = Math.random() > 0.5 ? 1 : -1
      const startX = side > 0 ? this.width + 50 + i * 40 : -50 - i * 40
      const grassY = 55

      const container = this.createEnemyGraphics(enemyType)
      container.position.set(startX, grassY)
      // Face toward the mound
      container.rotation = side > 0 ? Math.PI : 0
      this.enemyLayer.addChild(container)

      const enemy: EnemyInstance = {
        id: `enemy_${raidId}_${i}`,
        type: enemyType,
        x: startX,
        y: grassY,
        container,
        state: 'approaching',
        direction: -side,  // Face toward mound
        legPhase: Math.random() * Math.PI * 2,
        targetX: this.width / 2,  // Mound center
        targetY: grassY,
        speed: getEnemySpeed(enemyType),
        attackPhase: 0,
        deathProgress: 0,
        corpseValue: getCorpseValue(enemyType, strength)
      }

      this.enemies.push(enemy)
    }
  }

  // Main enemy update loop
  private updateEnemies(deltaSeconds: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i]

      switch (enemy.state) {
        case 'approaching':
          this.updateEnemyApproaching(enemy, deltaSeconds)
          break
        case 'fighting':
          this.updateEnemyFighting(enemy, deltaSeconds)
          break
        case 'dying':
          this.updateEnemyDying(enemy, deltaSeconds)
          break
        case 'retreating':
          this.updateEnemyRetreating(enemy, deltaSeconds)
          break
        case 'dead':
          // Handled by corpse system, remove from enemies array
          this.enemies.splice(i, 1)
          break
        case 'gone':
          // Remove from scene
          this.removeEnemy(enemy)
          this.enemies.splice(i, 1)
          break
      }
    }
  }

  private updateEnemyApproaching(enemy: EnemyInstance, delta: number): void {
    const dx = enemy.targetX - enemy.x
    const distance = Math.abs(dx)

    // Stop near the mound
    if (distance < 50) {
      // Close enough - wait for combat resolution
      // Just do idle animation
      enemy.legPhase += delta * 3
      const wobble = Math.sin(enemy.legPhase) * 0.03
      enemy.container.rotation = (enemy.direction > 0 ? 0 : Math.PI) + wobble
      return
    }

    // Move toward mound
    const moveDir = dx > 0 ? 1 : -1
    const moveAmount = Math.min(distance, enemy.speed * delta)
    enemy.x += moveDir * moveAmount
    enemy.direction = moveDir

    // Animate legs
    enemy.legPhase += delta * 12

    // Update visual
    enemy.container.position.set(enemy.x, enemy.y)
    const rotation = moveDir > 0 ? 0 : Math.PI
    enemy.container.rotation = rotation + Math.sin(enemy.legPhase) * 0.05
  }

  private updateEnemyFighting(enemy: EnemyInstance, delta: number): void {
    // Combat animation - jitter, attack lunges
    enemy.attackPhase += delta * 5

    // Shake/lunge animation
    const shakeX = Math.sin(enemy.attackPhase * 3) * 4
    const shakeY = Math.cos(enemy.attackPhase * 2) * 3

    enemy.container.position.set(
      enemy.x + shakeX,
      enemy.y + shakeY
    )

    // Rotation wobble during combat
    const baseRotation = enemy.direction > 0 ? 0 : Math.PI
    enemy.container.rotation = baseRotation + Math.sin(enemy.attackPhase * 4) * 0.15
  }

  private updateEnemyDying(enemy: EnemyInstance, delta: number): void {
    enemy.deathProgress += delta * 1.5  // ~0.7 second death animation

    const progress = Math.min(1, enemy.deathProgress)

    // Fall over animation - rotate to be upside down/on side
    const baseRotation = enemy.direction > 0 ? 0 : Math.PI
    enemy.container.rotation = baseRotation + (Math.PI * 0.5) * progress

    // Slight fade
    enemy.container.alpha = 1 - progress * 0.2

    // Legs curl effect via scale
    const visuals = ENEMY_VISUALS[enemy.type]
    enemy.container.scale.y = visuals.scale * (1 - progress * 0.2)

    if (enemy.deathProgress >= 1) {
      enemy.state = 'dead'
      this.convertToCorpse(enemy)
    }
  }

  private updateEnemyRetreating(enemy: EnemyInstance, delta: number): void {
    // Run away from mound
    const fleeDir = enemy.x < this.width / 2 ? -1 : 1
    enemy.x += fleeDir * enemy.speed * 1.8 * delta  // Faster when fleeing
    enemy.direction = fleeDir

    // Animate legs faster (panicked)
    enemy.legPhase += delta * 25

    enemy.container.position.set(enemy.x, enemy.y)
    const rotation = fleeDir > 0 ? 0 : Math.PI
    enemy.container.rotation = rotation + Math.sin(enemy.legPhase) * 0.1

    // Remove when off screen
    if (enemy.x < -100 || enemy.x > this.width + 100) {
      enemy.state = 'gone'
    }
  }

  // Remove enemy from scene
  private removeEnemy(enemy: EnemyInstance): void {
    if (this.enemyLayer) {
      this.enemyLayer.removeChild(enemy.container)
    }
    enemy.container.destroy()
  }

  // Convert dead enemy to harvestable corpse
  private convertToCorpse(enemy: EnemyInstance): void {
    if (!this.corpseLayer) return

    // Create corpse graphics
    const corpseContainer = this.createCorpseGraphics(enemy.type)
    corpseContainer.position.set(enemy.x, enemy.y)
    corpseContainer.rotation = enemy.container.rotation

    // Remove from enemy layer, add to corpse layer
    if (this.enemyLayer) {
      this.enemyLayer.removeChild(enemy.container)
    }
    enemy.container.destroy()
    this.corpseLayer.addChild(corpseContainer)

    const corpse: CorpseInstance = {
      id: enemy.id + '_corpse',
      enemyType: enemy.type,
      x: enemy.x,
      y: enemy.y,
      container: corpseContainer,
      totalValue: enemy.corpseValue,
      remainingValue: enemy.corpseValue,
      scale: ENEMY_VISUALS[enemy.type].scale
    }

    this.corpses.push(corpse)
  }

  // Trigger combat resolution - called when raid resolves
  resolveRaidVisuals(victory: boolean): void {
    // Transition all approaching enemies to fighting state
    for (const enemy of this.enemies) {
      if (enemy.state === 'approaching') {
        enemy.state = 'fighting'
        enemy.attackPhase = 0
      }
    }

    // After combat animation, apply outcome
    setTimeout(() => {
      this.applyRaidOutcome(victory)
    }, 2000)  // 2 seconds of combat animation
  }

  private applyRaidOutcome(victory: boolean): void {
    for (const enemy of this.enemies) {
      if (enemy.state === 'fighting') {
        if (victory) {
          enemy.state = 'dying'
          enemy.deathProgress = 0
        } else {
          enemy.state = 'retreating'
        }
      }
    }
    this.activeRaidId = null
  }

  // Clear all enemies (e.g., on game reset)
  clearEnemies(): void {
    for (const enemy of this.enemies) {
      this.removeEnemy(enemy)
    }
    this.enemies = []

    for (const corpse of this.corpses) {
      if (this.corpseLayer) {
        this.corpseLayer.removeChild(corpse.container)
      }
      corpse.container.destroy()
    }
    this.corpses = []

    this.activeRaidId = null
  }

  // Get corpses for harvesting by game logic
  getCorpses(): CorpseInstance[] {
    return this.corpses
  }

  // Harvest from a corpse (called by game logic when ants gather)
  harvestCorpse(corpseId: string, amount: number): number {
    const corpse = this.corpses.find(c => c.id === corpseId)
    if (!corpse) return 0

    const harvested = Math.min(amount, corpse.remainingValue)
    corpse.remainingValue -= harvested

    // Update visual - shrink as harvested
    const remainingPercent = corpse.remainingValue / corpse.totalValue
    const newScale = corpse.scale * (0.3 + 0.7 * remainingPercent)
    corpse.container.scale.set(newScale)
    corpse.container.alpha = 0.4 + 0.6 * remainingPercent

    // Remove if fully harvested
    if (corpse.remainingValue <= 0) {
      this.removeCorpse(corpse)
    }

    return harvested
  }

  // Remove a corpse
  private removeCorpse(corpse: CorpseInstance): void {
    const index = this.corpses.indexOf(corpse)
    if (index !== -1) {
      this.corpses.splice(index, 1)
    }
    if (this.corpseLayer) {
      this.corpseLayer.removeChild(corpse.container)
    }
    corpse.container.destroy()
  }
}
