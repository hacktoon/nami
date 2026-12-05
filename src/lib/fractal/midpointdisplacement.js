import { Random } from '/src/lib/random'
import { Point } from '/src/lib/math/point'
import { clamp } from '/src/lib/function'


export function midpointDisplacement(rect, source, target, callback) {
    const MIN = 1
    const MAX = rect.width - 2
    const middle = Math.round(rect.width / 2)

    function recurse(p1, p2) {
        if (Point.chebyshevDistance(p1, p2) <= 1) {
            callback(p1)
            callback(p2)
            return
        }
        const midpoint = generateMidpoint(p1, p2)
        recurse(p1, midpoint)
        recurse(midpoint, p2)
    }

    function generateMidpoint(p1, p2) {
        const [x1, y1] = p1
        const [x2, y2] = p2
        const dx = Math.abs(x2 - x1)
        const dy = Math.abs(y2 - y1)
        // base midpoint
        const avgX = Math.round((x1 + x2) / 2)
        const avgY = Math.round((y1 + y2) / 2)
        const radius = Math.round(Point.chebyshevDistance(p1, p2) / 2)
        const fromRange = (avg, delta) => {
            const min = Math.max(avg - radius, MIN)
            const max = Math.min(avg + radius, MAX)
            return Random.int(min, max)
        }
        const x = dx > dy ? avgX : fromRange(avgX, dx)
        const y = dx > dy ? fromRange(avgY, dy) : avgY
        return [x, y]
    }
    recurse(source, target)
}


function rangePoints(min, max) {
    const [x1, y1] = p1
    const [x2, y2] = p2
    const dx = Math.abs(x2 - x1)
    const dy = Math.abs(y2 - y1)
    const avgX = Math.round((x1 + x2) / 2)
    const avgY = Math.round((y1 + y2) / 2)
    const fromRange = (avg, delta) => {
        const offset = Math.max(1, delta)
        return Random.int(
            Math.max(avg - offset, MIN),
            Math.min(avg + offset, MAX)
        )
    }
    const x = dx > dy ? avgX : fromRange(avgX, dx)
    const y = dx > dy ? fromRange(avgY, dy) : avgY
    return [x, y]
}