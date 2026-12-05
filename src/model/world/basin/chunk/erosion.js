import { midpointDisplacement } from '/src/lib/fractal/midpointdisplacement'
import { ConcurrentFill } from '/src/lib/floodfill/concurrent'
import { Random } from '/src/lib/random'
import { Point } from '/src/lib/math/point'
import { Direction } from '/src/lib/math/direction'
import { PointSet } from '/src/lib/math/point/set'


const EROSION = 1
const MIDDLE_OFFSET = 1  // used to avoid midpoints on middle
const MIDPOINT_RATE = .5  // random point in 40% of chunkrect area around center point


export function buildRoutePoints(baseContext) {
    // Each chunk has routes on its sides. A gate connects two chunks
    // and is the same for both by averaging its joints
    const { world, worldPoint, chunk, chunkRect } = baseContext
    const basin = world.basin.get(worldPoint)
    const routes = []
    const midPoint = buildChunkMidpoint(chunkRect)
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
        routes.push({ source, target, direction, isOutflow })
    }
    return routes
}


export function buildErosionPoints(routes, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { world, chunkRect, worldPoint } = context
    const points = new PointSet(chunkRect)
    // if (! (worldPoint[0] == 37 && worldPoint[1] == 37)) return points
    const basin = world.basin.get(worldPoint)
    for (let route of routes) {
        const { source, target } = route
        midpointDisplacement(chunkRect, source, target, point => {
            points.add(point)
            if (basin.isDivide) return
            expandErosionPoints(points, point, context)
        })
    }
    return points
}


function expandErosionPoints(points, point, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { world, chunkRect, worldPoint } = context
    const isBorder = world.surface.isBorder(worldPoint)
    const [wpx, wpy] = worldPoint
    const odd = (wpx + wpy) % 2 === 0
    if (isBorder || odd) {
        Point.adjacents(point, side => {
            if (isBorder) {
                points.add(side)
                return
            }
            if (! chunkRect.isEdge(point) && Random.chance(.5))
                points.add(side)
        })
    }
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

// TODO: mark borders while tracing path to avoid rivers joining on diagonals

export function buildErosionPoints_old(routes, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { world, chunkRect, worldPoint } = context
    const gateMap = new Map(routes.map(gate => [gate.direction.id, gate]))
    const erosionPoints = new PointSet(chunkRect)
    const basin = world.basin.get(worldPoint)
    for (let direction of basin.directions) {
        const gate = gateMap.get(direction.id)
        buildWalkPoints(erosionPoints, gate, context)
    }
    return erosionPoints
}


function buildFillPoints(erosionPoints, gate, context) {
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
        fillGrid.set(fillPoint, EROSION)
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


function buildWalkPoints(erosionPoints, gate, baseContext) {
    // reads the direction bitmask data and create points for chunk grid
    const { source, target, direction, isOutflow } = gate
    let currentPoint = source
    let prevPoint = source
    const context = {...baseContext, erosionPoints}
    let maxIter = 1000  // avoid infinite loops
    while (true || maxIter > 0) {
        prevPoint = currentPoint
        erosionPoints.add(prevPoint)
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
    const { chunkRect } = context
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



// function _setCorners(world, model, fillPoint, direction) {
//     if (!Direction.isDiagonal(direction))
//         return
//     for (let sideDirection of Direction.getComponents(direction)) {
//         const sidePoint = Point.atDirection(fillPoint, sideDirection)
//         // mirror directions in one axis  '/'  =>  '\'
//         const x = sideDirection.axis[0] == 0 ? direction.axis[0] : -1 * direction.axis[0]
//         const y = sideDirection.axis[1] == 0 ? direction.axis[1] : -1 * direction.axis[1]
//         const sideCornerDir = Direction.fromAxis(x, y)
//         if (world.surface.isWater(fillPoint)) {
//             model.waterCorner .add(sidePoint, sideCornerDir)
//         } else {
//             model.riverCorner .add(sidePoint, sideCornerDir)
//         }
//     }
// }