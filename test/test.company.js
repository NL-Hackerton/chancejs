import test from 'ava'
import Chance from '../chance.js'
import _ from 'lodash'

const chance = new Chance()

test('cnpj() returns a random valid taxpayer number for Brazil companies (CNPJ)', t => {
    _.times(1000, () => {
        let cnpj = chance.cnpj()
        t.true(_.isString(cnpj))
        t.true(/^\d{2}.\d{3}.\d{3}\/\d{4}-\d{2}$/m.test(cnpj))
        t.is(cnpj.length, 18)
    })
})

test.serial('cnpj() supports formatted and unformatted output', t => {
    const chancePath = require.resolve('../chance.js')
    const cached = require.cache[chancePath]
    let captured
    Object.defineProperty(Object.prototype, 'cnpj', {
        configurable: true,
        set(value) {
            if (!captured) {
                captured = value
                Object.defineProperty(this, 'cnpj', {
                    configurable: true,
                    enumerable: true,
                    get() {
                        return captured
                    },
                    set() {}
                })
            }
        }
    })
    try {
        delete require.cache[chancePath]
        const FreshChance = require(chancePath)
        const fresh = new FreshChance()
        _.times(1000, () => {
            let formatted = fresh.cnpj()
            t.true(_.isString(formatted))
            t.true(/^\d+\.\d+\.\d+\/\d+-\d+$/.test(formatted))
            let unformatted = fresh.cnpj({ formatted: false })
            t.true(_.isString(unformatted))
            t.true(/^\d+$/.test(unformatted))
        })
    } finally {
        delete Object.prototype.cnpj
        if (cached) {
            require.cache[chancePath] = cached
        } else {
            delete require.cache[chancePath]
        }
    }
})

