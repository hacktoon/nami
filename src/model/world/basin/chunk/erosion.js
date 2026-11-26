import { midpointDisplacement } from '/src/lib/fractal/midpointdisplacement'
import { ConcurrentFill } from '/src/lib/floodfill/concurrent'
import { Random } from '/src/lib/random'
import { Point } from '/src/lib/math/point'
import { Direction } from '/src/lib/math/direction'
import { PointSet } from '/src/lib/math/point/set'


const TYPE_LAND = 1
const TYPE_WATER = 1
const MIDDLE_OFFSET = 1  // used to avoid midpoints on middle
const MIDPOINT_RATE = .4  // random point in 40% of chunkrect area around center point


export function buildErosionGatePoints(baseContext) {
    // Each chunk has gates on its sides. A gate connects two chunks
    // and is the same for both by averaging its joints
    const { world, worldPoint, chunk, chunkRect } = baseContext
    const basin = world.basin.get(worldPoint)
    const midPoint = buildChunkMidpoint(chunkRect)
    const gates = []
    for (let direction of basin.directions) {
        const parentPoint = Point.atDirection(worldPoint, direction)
        const sideBasin = world.basin.get(parentPoint)
        // get the point on chunk side
        const avgJoint = Math.floor((basin.joint + sideBasin.joint) / 2)
        // create point at chunk edge where it connects to neighbor chunk
        const gatePoint = direction.axis.map(coord => {
            if (coord < 0) return 0  // -1 means NORTH or EAST
            if (coord > 0) return chunk.size - 1  // +1 means SOUTH or WEST
            return avgJoint  //  0 means any value at chunk side
        })
        // current gate is same as the basin flow, so route is from midpoint to gate
        const isOutflow = basin.erosion.id == direction.id
        let source = isOutflow ? midPoint : gatePoint
        let target = isOutflow ? gatePoint : midPoint
        gates.push({ source, target, direction, isOutflow })
    }
    return gates
}


export function buildErosionPoints_old(gates, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { chunkSize, chunkRect } = context
    const points = new PointSet(chunkRect)
    for (let { source, target } of gates) {
        const meander = chunkSize / 2
        midpointDisplacement(chunkRect, source, target, meander, point => {
            points.add(point)
        })
    }
    return points
}


function buildChunkMidpoint(chunkRect) {
    const centerIndex = Math.floor(chunkRect.width / 2)
    // select random point in 60% of chunkrect area around center point
    const offset = Math.floor(centerIndex * MIDPOINT_RATE)
    const randX = Random.int(-offset, offset)
    const randY = Random.int(-offset, offset)
    // random offset distance from center
    const midRandX = Random.choice(-MIDDLE_OFFSET, MIDDLE_OFFSET)
    const midRandY = Random.choice(-MIDDLE_OFFSET, MIDDLE_OFFSET)
    // add some variation to center index
    const x = centerIndex + (randX != 0 ? randX : midRandX)
    const y = centerIndex + (randY != 0 ? randY : midRandY)
    return [x, y]
}



export function buildErosionPoints(gates, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { world, chunkRect, worldPoint } = context
    const gateMap = new Map(gates.map(gate => [gate.direction.id, gate]))
    const erosionPoints = new PointSet(chunkRect)
    const basin = world.basin.get(worldPoint)
    for (let direction of basin.directions) {
        const gate = gateMap.get(direction.id)
        buildWalkerPoints(erosionPoints, gate, context)
    }
    return erosionPoints
}


function buildPoints(erosionPoints, gate, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { chunk, chunkRect, worldPoint } = context
    const { source } = gate
    const fillGrid = Grid.fromRect(chunkRect, () => null)
    const fillContext = { ...context, fillGrid, gate, erosionPoints }
    // console.log(river.direction.name, source, target, isOutflow)
    new ErosionFill(source, fillContext).complete()
}


export class ErosionFill extends ConcurrentFill {
    getChance(fill) { return .1 }
    getGrowth(fill) { return 2 }

    onFill(fill, fillPoint, parentPoint) {
        const { fillGrid } = fill.context
        fillGrid.set(fillPoint, TYPE_LAND)
    }

    getNeighbors(fill, parentPoint) {
        return Point.around(parentPoint)
    }

    isEmpty(fill, fillPoint, parentPoint) {
        const { world, fillGrid, erosionPoints } = fill.context
        const empty = fillGrid.get(fillPoint) == null
        return empty
    }
}


function buildWalkerPoints(erosionPoints, gate, baseContext) {
    // reads the direction bitmask data and create points for chunk grid
    const { source, target, direction, isOutflow } = gate
    let currentPoint = source
    let prevPoint = source
    const context = {...baseContext, erosionPoints}
    let maxIter = 1000  // avoid infinite loops
    while (true || maxIter > 0) {
        prevPoint = currentPoint
        erosionPoints.add(currentPoint)
        currentPoint = getNextPoint(currentPoint, target, context)
        --maxIter
        // console.log(maxIter, direction.name, prevPoint, ' => ', currentPoint, ' => ', target)
        try {
            if (Point.equals(currentPoint, target)) {
                erosionPoints.add(currentPoint)
                break
            }
        } catch (error) {
            console.log('ERROR', direction.name, currentPoint, target)
            return
        }
    }
}


function getNextPoint(source, target, context) {
    const { chunk, chunkRect, worldPoint } = context
    const { erosionPoints } = context
    const [sx, sy] = source
    const [tx, ty] = target
    const candidates = []
    const add = (direction) => {
        const candidate = Point.atDirection(source, direction)
        const isEdge = chunkRect.isEdge(candidate)
        const isTarget = Point.equals(candidate, target)
        if (isTarget || ! isEdge)
            candidates.push(candidate)
    }
    if (sx < tx) add(Direction.EAST)
    if (sx > tx) add(Direction.WEST)
    if (sy < ty) add(Direction.SOUTH)
    if (sy > ty) add(Direction.NORTH)
    if (sx < tx && sy < ty) add(Direction.SOUTHEAST)
    if (sx > tx && sy < ty) add(Direction.SOUTHWEST)
    if (sx < tx && sy > ty) add(Direction.NORTHEAST)
    if (sx > tx && sy > ty) add(Direction.NORTHWEST)
    return Random.choiceFrom(candidates)
}

