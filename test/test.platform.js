import test from 'ava'
import Chance from '../chance.js'

const chance = new Chance()
const chancePath = require.resolve('../chance.js')

function withoutGlobals(names, fn) {
    const descriptors = {}
    names.forEach((name) => {
        descriptors[name] = Object.getOwnPropertyDescriptor(global, name)
        delete global[name]
    })
    const cached = require.cache[chancePath]
    delete require.cache[chancePath]
    try {
        return fn(require(chancePath))
    } finally {
        if (cached) {
            require.cache[chancePath] = cached
        } else {
            delete require.cache[chancePath]
        }
        names.forEach((name) => {
            if (descriptors[name]) {
                Object.defineProperty(global, name, descriptors[name])
            }
        })
    }
}

function withGlobals(values, fn) {
    const descriptors = {}
    Object.keys(values).forEach((name) => {
        descriptors[name] = Object.getOwnPropertyDescriptor(global, name)
        global[name] = values[name]
    })
    const cached = require.cache[chancePath]
    delete require.cache[chancePath]
    try {
        return fn(require(chancePath))
    } finally {
        if (cached) {
            require.cache[chancePath] = cached
        } else {
            delete require.cache[chancePath]
        }
        Object.keys(values).forEach((name) => {
            if (descriptors[name]) {
                Object.defineProperty(global, name, descriptors[name])
            } else {
                delete global[name]
            }
        })
    }
}

function withoutObjectKeys(fn) {
    const keys = Object.keys
    delete Object.keys
    const cached = require.cache[chancePath]
    delete require.cache[chancePath]
    try {
        return fn(require(chancePath))
    } finally {
        Object.keys = keys
        if (cached) {
            require.cache[chancePath] = cached
        } else {
            delete require.cache[chancePath]
        }
    }
}

// chance.buffer()
test.serial('buffer() throws UnsupportedError when Buffer is unavailable', t => {
    withoutGlobals(['Buffer'], () => {
        let error
        try {
            chance.buffer()
        } catch (err) {
            error = err
        }
        t.truthy(error)
        t.true(error instanceof Error)
        t.is(error.name, 'UnsupportedError')
        t.is(error.message, 'Sorry, the buffer() function is not supported on your platform')
    })
})

// chance.wp8_anid2()
test.serial('wp8_anid2() uses the Buffer base64 encoder when btoa is unavailable', t => {
    withoutGlobals(['btoa'], (FreshChance) => {
        const fresh = new FreshChance()
        const anid2 = fresh.wp8_anid2()
        t.true(typeof anid2 === 'string')
        t.true(/^([0-9a-zA-Z]){43}=$/.test(anid2))
        t.is(anid2.length, 44)
    })
})

test.serial('wp8_anid2() throws when no base64 encoder is available', t => {
    withoutGlobals(['btoa', 'Buffer'], (FreshChance) => {
        const fresh = new FreshChance()
        let error
        try {
            fresh.wp8_anid2()
        } catch (err) {
            error = err
        }
        t.truthy(error)
        t.is(error.message, 'No Base64 encoder available.')
    })
})

// chance.set()/get()
test.serial('set() and get() work when Object.keys is unavailable', t => {
    withoutObjectKeys((FreshChance) => {
        const fresh = new FreshChance()
        fresh.set('customKey', { a: 1 })
        t.deepEqual(fresh.get('customKey'), { a: 1 })
        fresh.set({ mergedKey: { b: 2 } })
        t.deepEqual(fresh.get('mergedKey'), { b: 2 })
        t.is(typeof fresh.first(), 'string')
    })
})

// module registration

test.serial('registers as an AMD module when define.amd is available', t => {
    let deps
    let factory
    const defineFn = (moduleDeps, moduleFactory) => {
        deps = moduleDeps
        factory = moduleFactory
    }
    defineFn.amd = true
    withGlobals({ define: defineFn }, (FreshChance) => {
        t.deepEqual(deps, [])
        t.is(factory(), FreshChance)
    })
})

test.serial('defines Chance on self when importScripts is available for workers', t => {
    const workerSelf = {}
    withGlobals({ importScripts: () => {}, self: workerSelf }, (FreshChance) => {
        t.is(workerSelf.Chance, FreshChance)
    })
})

test.serial('defines Chance and chance on window when document is available', t => {
    const win = { document: {} }
    withGlobals({ window: win }, (FreshChance) => {
        t.is(win.Chance, FreshChance)
        t.true(win.chance instanceof FreshChance)
    })
})
