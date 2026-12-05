import { midpointDisplacement } from '/src/lib/fractal/midpointdisplacement'
import { ConcurrentFill } from '/src/lib/floodfill/concurrent'
import { PointSet } from '/src/lib/math/point/set'
import { PointMap } from '/src/lib/math/point/map'
import { Point } from '/src/lib/math/point'
import { Random } from '/src/lib/random'
import { Direction } from '/src/lib/math/direction'
import { Grid } from '/src/lib/grid'


export const TYPE_RIVER = 1
export const TYPE_RIVER_SIDE = 2
export const TYPE_OTHER = 3


export function buildRiverGrid(context) {
    // reads the wire data and create points for chunk grid
    const {world, worldPoint, chunk, chunkRect} = context
    const pointMaskMap = buildPointMaskMap(context)
    return Grid.fromRect(chunkRect, chunkPoint => {
        if (pointMaskMap.has(chunkPoint)) {
            return TYPE_RIVER
        }
        return TYPE_OTHER
    })
}



export function buildRiverPoints(gates, context) {
    // reads the direction bitmask data and create points for chunk grid
    const { world, chunkRect, worldPoint } = context
    const gateMap = new Map(gates.map(gate => [gate.direction.id, gate]))
    const points = new PointSet(chunkRect)
    for (let river of world.basin.getRivers(worldPoint)) {
        const gate = gateMap.get(river.direction.id)
        buildPoints(points, gate, context)
    }
    // if (worldPoint[0] == 37 && worldPoint[1] == 37) {

    // }
    return points
}


function buildPoints(erosionPoints, gate, baseContext) {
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
        if (isTarget || ! isEdge )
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




// export function buildErosionPoints_old(routes, context) {
//     // reads the direction bitmask data and create points for chunk grid
//     const { world, chunkRect, worldPoint } = context
//     const gateMap = new Map(routes.map(gate => [gate.direction.id, gate]))
//     const erosionPoints = new PointSet(chunkRect)
//     const basin = world.basin.get(worldPoint)
//     for (let direction of basin.directions) {
//         const gate = gateMap.get(direction.id)
//         buildWalkPoints(erosionPoints, gate, context)
//     }
//     return erosionPoints
// }


// function buildWalkPoints(erosionPoints, gate, baseContext) {
//     // reads the direction bitmask data and create points for chunk grid
//     const { source, target, direction, isOutflow } = gate
//     let currentPoint = source
//     let prevPoint = source
//     const context = {...baseContext, erosionPoints}
//     let maxIter = 1000  // avoid infinite loops
//     while (true || maxIter > 0) {
//         prevPoint = currentPoint
//         erosionPoints.add(prevPoint)
//         currentPoint = getNextPoint(currentPoint, target, context)
//         --maxIter
//         // console.log(maxIter, direction.name, prevPoint, ' => ', currentPoint, ' => ', target)
//         try {
//             if (Point.equals(currentPoint, target)) {
//                 erosionPoints.add(currentPoint)
//                 break
//             }
//         } catch (error) {
//             console.log('ERROR', direction.name, currentPoint, target)
//             return
//         }
//     }
// }


// function getNextPoint(source, target, context) {
//     const { chunkRect } = context
//     const [sx, sy] = source
//     const [tx, ty] = target
//     const candidates = []
//     const add = (direction) => {
//         const candidate = Point.atDirection(source, direction)
//         const isEdge = chunkRect.isEdge(candidate)
//         const isTarget = Point.equals(candidate, target)
//         if (isTarget || ! isEdge)
//             candidates.push(candidate)
//     }
//     if (sx < tx) add(Direction.EAST)
//     if (sx > tx) add(Direction.WEST)
//     if (sy < ty) add(Direction.SOUTH)
//     if (sy > ty) add(Direction.NORTH)
//     if (sx < tx && sy < ty) add(Direction.SOUTHEAST)
//     if (sx > tx && sy < ty) add(Direction.SOUTHWEST)
//     if (sx < tx && sy > ty) add(Direction.NORTHEAST)
//     if (sx > tx && sy > ty) add(Direction.NORTHWEST)
//     return Random.choiceFrom(candidates)
// }

