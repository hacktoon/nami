import { Random } from '/src/lib/random'

// bitmap code
//  128     1      2
//     NW   N   NE
//  64 W    o    E 4
//     SW   S   SE
//   32     16     8

const CENTER_ID = 0
const N_ID      = 1
const NE_ID     = 2
const E_ID      = 3
const SE_ID     = 4
const S_ID      = 5
const SW_ID     = 6
const W_ID      = 7
const NW_ID     = 8


const CARDINAL_IDS = [N_ID, S_ID, E_ID, W_ID]
const DIAGONAL_IDS = [NE_ID, NW_ID, SE_ID, SW_ID]

// these id counts starts from north, clockwise
const DIRECTIONS = {
    CENTER: Object.freeze({
        id: CENTER_ID,
        code: 0,
        shortName: 'C',
        name: 'CENTER',
        symbol: 'o',
        axis: [0,  0],
        components: [CENTER_ID],
        opposite: CENTER_ID
    }),
    NORTH: Object.freeze({
        id: N_ID,
        code: 1,
        shortName: 'N',
        name: 'NORTH',
        symbol: '\u2191',
        axis: [0, -1],
        components: [NE_ID, NW_ID],
        opposite: S_ID
    }),
    NORTHEAST: Object.freeze({
        id: NE_ID,
        code: 2,
        shortName: 'NE',
        name: 'NORTHEAST',
        symbol: '\u2197',
        axis: [1, -1],
        components: [N_ID, E_ID],
        opposite: SW_ID
    }),
    EAST: Object.freeze({
        id: E_ID,
        code: 4,
        shortName: 'E',
        name: 'EAST',
        symbol: '\u2192',
        axis: [1,  0],
        components: [NE_ID, SE_ID],
        opposite: W_ID
    }),
    SOUTHEAST: Object.freeze({
        id: SE_ID,
        code: 8,
        shortName: 'SE',
        name: 'SOUTHEAST',
        symbol: '\u2198',
        axis: [1,  1],
        components: [S_ID, E_ID],
        opposite: NW_ID
    }),
    SOUTH: Object.freeze({
        id: S_ID,
        code: 16,
        shortName: 'S',
        name: 'SOUTH',
        symbol: '\u2193',
        axis: [0,  1],
        components: [SW_ID, SE_ID],
        opposite: N_ID
    }),
    SOUTHWEST: Object.freeze({
        id: SW_ID,
        code: 32,
        shortName: 'SW',
        name: 'SOUTHWEST',
        symbol: '\u2199',
        axis: [-1,  1],
        components: [S_ID, W_ID],
        opposite: NE_ID
    }),
    WEST: Object.freeze({
        id: W_ID,
        code: 64,
        shortName: 'W',
        name: 'WEST',
        symbol: '\u2190',
        axis: [-1,  0],
        components: [NW_ID, SW_ID],
        opposite: E_ID
    }),
    NORTHWEST: Object.freeze({
        id: NW_ID,
        code: 128,
        shortName: 'NW',
        name: 'NORTHWEST',
        symbol: '\u2196',
        axis: [-1, -1],
        components: [N_ID, W_ID],
        opposite: SE_ID
    }),
}


// map a diagonal point X to its orthogonal neighbors and its direction back to X
const DIAGONAL_NEIGHBORS = new Map([
    [NE_ID, [{[E_ID]: DIRECTIONS.NORTHWEST}, {[N_ID]: DIRECTIONS.SOUTHEAST}]],
    [NW_ID, [{[W_ID]: DIRECTIONS.NORTHEAST}, {[N_ID]: DIRECTIONS.SOUTHWEST}]],
    [SE_ID, [{[E_ID]: DIRECTIONS.SOUTHWEST}, {[S_ID]: DIRECTIONS.NORTHEAST}]],
    [SW_ID, [{[W_ID]: DIRECTIONS.SOUTHEAST}, {[S_ID]: DIRECTIONS.NORTHWEST}]],
])


// map an axis pair to its direction
const AXIS_MAP = Object.freeze({
    [-1]: Object.freeze({
        [-1]: DIRECTIONS.NORTHWEST,
        [ 0]: DIRECTIONS.WEST,
        [ 1]: DIRECTIONS.SOUTHWEST,
    }),
    [0]: Object.freeze({
        [-1]: DIRECTIONS.NORTH,
        [ 0]: DIRECTIONS.CENTER,
        [ 1]: DIRECTIONS.SOUTH,
    }),
    [1]: Object.freeze({
        [-1]: DIRECTIONS.NORTHEAST,
        [ 0]: DIRECTIONS.EAST     ,
        [ 1]: DIRECTIONS.SOUTHEAST
    }),
})


const DIRECTION_MAP = (() => {
    let _map = {}
    for(let [name, props] of Object.entries(DIRECTIONS)) {
        _map[props.id] = props
    }
    return _map
})()


const ALL = [
    DIRECTIONS.NORTH,
    DIRECTIONS.EAST,
    DIRECTIONS.SOUTH,
    DIRECTIONS.WEST,
    DIRECTIONS.NORTHEAST,
    DIRECTIONS.NORTHWEST,
    DIRECTIONS.SOUTHEAST,
    DIRECTIONS.SOUTHWEST,
]


export class Direction {
    static get CENTER () { return DIRECTION_MAP[CENTER_ID] }
    static get NORTH () { return DIRECTION_MAP[N_ID] }
    static get EAST () { return DIRECTION_MAP[E_ID] }
    static get SOUTH () { return DIRECTION_MAP[S_ID] }
    static get WEST () { return DIRECTION_MAP[W_ID] }
    static get NORTHEAST () { return DIRECTION_MAP[NE_ID] }
    static get NORTHWEST () { return DIRECTION_MAP[NW_ID] }
    static get SOUTHEAST () { return DIRECTION_MAP[SE_ID] }
    static get SOUTHWEST () { return DIRECTION_MAP[SW_ID] }

    static fromId(id) { return DIRECTION_MAP[id] }

    static fromAxis(x, y) { return AXIS_MAP[x][y] }

    static getComponents(direction) {
        return direction.components.map(id => Direction.fromId(id))
    }

    static getOpposite(direction) {
        return Direction.fromId(direction.opposite)
    }

    static getAll() { return ALL }

    static random() { return Random.choiceFrom(ALL) }

    static randomCardinal() {
        return Random.choice(
            DIRECTIONS.NORTH,
            DIRECTIONS.EAST,
            DIRECTIONS.SOUTH,
            DIRECTIONS.WEST
        )
    }

    static equals(d1, d2) {
        return d1.id === d2.id
    }

    // static isCardinal(direction) {
    //     return [N_ID, E_ID, S_ID, W_ID].includes(direction.id)
    // }

    static isDiagonal(direction) {
        return DIAGONAL_IDS.includes(direction.id)
    }

    static getDiagonalNeighbors() {
        return DIAGONAL_NEIGHBORS
    }
}
