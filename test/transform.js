'use strict'

var describe = require('node:test').describe
var it = require('node:test').it

var assert = require('assert')
var svgpath = require('../')

describe('Transform', function () {
  describe('translate', function () {
    it('x only', function () {
      assert.strictEqual(
        svgpath('M10 10 L15 15').transform('translate(20)').toString(),
        'M30 10L35 15'
      )
    })

    it('x and y', function () {
      assert.strictEqual(
        svgpath('M10 10 L15 15').transform('translate(20,10)').toString(),
        'M30 20L35 25')
    })

    it('x and y with relatives curves', function () {
      assert.strictEqual(
        svgpath('M10 10 c15 15, 20 10, 15 15').transform('translate(20,10)').toString(),
        'M30 20c15 15 20 10 15 15'
      )
    })

    it('x and y with absolute curves', function () {
      assert.strictEqual(
        svgpath('M10 10 C15 15, 20 10, 15 15').transform('translate(20,10)').toString(),
        'M30 20C35 25 40 20 35 25'
      )
    })

    it('rel after translate sequence should not break translate if first m (#10)', function () {
      var p = 'm70 70 l20 20 l-20 0 l0 -20'

      assert.strictEqual(
        svgpath(p).translate(100, 100).toString(),
        'M170 170l20 20-20 0 0-20'
      )

      assert.strictEqual(
        svgpath(p).translate(100, 100).rel().toString(),
        'M170 170l20 20-20 0 0-20'
      )
    })
  })

  describe('rotate', function () {
    it('rotate by 90 degrees about point(10, 10)', function () {
      assert.strictEqual(
        svgpath('M10 10L15 10').transform('rotate(90, 10, 10)').round(0).toString(),
        'M10 10L10 15'
      )
    })

    it('rotate by -90 degrees about point (0,0)', function () {
      assert.strictEqual(
        svgpath('M0 10L0 20').transform('rotate(-90)').round(0).toString(),
        'M10 0L20 0'
      )
    })
  })

  describe('scale', function () {
    it('scale picture by 2', function () {
      assert.strictEqual(
        svgpath('M5 5L15 20').transform('scale(2)').toString(),
        'M10 10L30 40'
      )
    })

    it('scale picture with x*0.5 and y*1.5', function () {
      assert.strictEqual(
        svgpath('M5 5L30 20').transform('scale(.5, 1.5)').toString(),
        'M2.5 7.5L15 30'
      )
    })

    it('scale picture with x*0.5 and y*1.5 with relative elements', function () {
      assert.strictEqual(
        svgpath('M5 5c15 15, 20 10, 15 15').transform('scale(.5, 1.5)').toString(),
        'M2.5 7.5c7.5 22.5 10 15 7.5 22.5'
      )
    })
  })

  describe('skew', function () {
    // SkewX matrix [ 1, 0, 4, 1, 0, 0 ],
    // x = x*1 + y*4 + 0 = x + y*4
    // y = x*0 + y*1 + 0 = y
    it('skewX', function () {
      assert.strictEqual(
        svgpath('M5 5L15 20').transform('skewX(75.96)').round(0).toString(),
        'M25 5L95 20'
      )
    })

    // SkewY matrix [ 1, 4, 0, 1, 0, 0 ],
    // x = x*1 + y*0 + 0 = x
    // y = x*4 + y*1 + 0 = y + x*4
    it('skewY', function () {
      assert.strictEqual(
        svgpath('M5 5L15 20').transform('skewY(75.96)').round(0).toString(),
        'M5 25L15 80'
      )
    })
  })

  describe('matrix', function () {
    // x = x*1.5 + y/2 + ( absolute ? 10 : 0)
    // y = x/2 + y*1.5 + ( absolute ? 15 : 0)
    it('path with absolute segments', function () {
      assert.strictEqual(
        svgpath('M5 5 C20 30 10 15 30 15').transform('matrix(1.5, 0.5, 0.5, 1.5 10, 15)').toString(),
        'M20 25C55 70 32.5 42.5 62.5 52.5'
      )
    })

    it('path with relative segments', function () {
      assert.strictEqual(
        svgpath('M5 5 c10 12 10 15 20 30').transform('matrix(1.5, 0.5, 0.5, 1.5 10, 15)').toString(),
        'M20 25c21 23 22.5 27.5 45 55'
      )
    })
  })

  describe('combinations', function () {
    it('scale + translate', function () {
      assert.strictEqual(
        svgpath('M0 0 L 10 10 20 10').transform('translate(100,100) scale(2,3)').toString(),
        'M100 100L120 130 140 130'
      )
    })

    it('scale + rotate', function () {
      assert.strictEqual(
        svgpath('M0 0 L 10 10 20 10').transform('rotate(90) scale(2,3)').round(0).toString(),
        'M0 0L-30 20-30 40'
      )
    })

    it('rotate + skewX', function () {
      assert.strictEqual(
        svgpath('M0 0 L 10 10 20 10').transform('skewX(75.96) scale(2,3)').round(0).toString(),
        'M0 0L140 30 160 30'
      )
    })
  })

  describe('params separators', function () {
    it('sign or dot starts a new param', function () {
      assert.strictEqual(svgpath('M1 1').transform('translate(10-5)').toString(), 'M11-4')
      assert.strictEqual(svgpath('M1 1').transform('translate(.5.5)').toString(), 'M1.5 1.5')
      assert.strictEqual(svgpath('M1 1').transform('scale(2-1)').toString(), 'M2-1')
      assert.strictEqual(svgpath('M1 1').transform('translate(10+5)').toString(), 'M11 6')
      assert.strictEqual(
        svgpath('M10 10L15 10').transform('rotate(90-10-10)').round(0).toString(),
        'M-30 10L-30 15'
      )
      assert.strictEqual(
        svgpath('M5 5').transform('matrix(1.5.5.5 1.5-10-15)').toString(),
        'M0-5'
      )
    })

    it('exponents and leading plus', function () {
      assert.strictEqual(svgpath('M1 1').transform('translate(1e1-1E+1)').toString(), 'M11-9')
      assert.strictEqual(svgpath('M1 1').transform('translate(+10+5)').toString(), 'M11 6')
      assert.strictEqual(svgpath('M1 1').transform('translate(1e-1.5)').toString(), 'M1.1 1.5')
      assert.strictEqual(svgpath('M1 1').transform('translate(1.e1.5)').toString(), 'M11 1.5')
    })

    it('several transforms', function () {
      assert.strictEqual(
        svgpath('M1 1').transform('translate(10-5)scale(2-1), translate(.5.5)').toString(),
        'M13-6.5'
      )
    })

    it('whitespace and comma separators work as before', function () {
      assert.strictEqual(svgpath('M1 1').transform('translate( 10 , -5 )').toString(), 'M11-4')
      assert.strictEqual(svgpath('M1 1').transform('translate(\t10\t-5 )').toString(), 'M11-4')
      assert.strictEqual(svgpath('M1 1').transform('translate(10,-5,)').toString(), 'M1 1')
      assert.strictEqual(svgpath('M1 1').transform('translate(10,)').toString(), 'M11 1')
    })

    it('invalid param still counts as 0', function () {
      assert.strictEqual(svgpath('M1 1').transform('translate(10px 5)').toString(), 'M1 6')
      assert.strictEqual(svgpath('M1 1').transform('translate(1e 5)').toString(), 'M1 6')
      assert.strictEqual(svgpath('M1 1').transform('translate(10-5px)').toString(), 'M1 1')
      assert.strictEqual(svgpath('M1 1').transform('scale(2 x)').toString(), 'M2 0')
      assert.strictEqual(svgpath('M1 1').transform('translate(1e.5)').toString(), 'M1 1')
      assert.strictEqual(svgpath('M1 1').transform('translate(10-.)').toString(), 'M1 1')
    })
  })

  describe('misc', function () {
    it('empty transforms', function () {
      assert.strictEqual(
        svgpath('M0 0 L 10 10 20 10')
          .transform('rotate(0) scale(1,1) translate(0,0) skewX(0) skewY(0)')
          .round(0)
          .toString(),
        'M0 0L10 10 20 10'
      )
    })

    it('wrong params count in transforms', function () {
      assert.strictEqual(
        svgpath('M0 0 L 10 10 20 10')
          .transform('rotate(10,0) scale(10,10,1) translate(10,10,0) skewX(10,0) skewY(10,0) matrix(0)')
          .round(0)
          .toString(),
        'M0 0L10 10 20 10'
      )
    })

    it('segment replacement [H,V] => L', function () {
      assert.strictEqual(
        svgpath('M0 0 H 10 V 10 Z M 100 100 h 15 v -10').transform('rotate(45)').round(0).toString(),
        'M0 0L7 7 0 14ZM0 141l11 11 7-7'
      )
    })

    it('nothing to transform', function () {
      // coverage
      assert.strictEqual(
        svgpath('M10 10 L15 15').transform('   ').toString(),
        'M10 10L15 15'
      )
    })

    it('first m should be processed as absolute', function () {
      var p = svgpath('m70 70 70 70')

      // By default parser force first 'm' to upper case
      // and we don't fall into troubles.
      assert.strictEqual(
        p.translate(100, 100).toString(),
        'M170 170l70 70'
      )

      // Emulate first 'm'.
      p = svgpath('m70 70 70 70')
      p.segments[0][0] = 'm'

      assert.strictEqual(
        p.translate(100, 100).toString(),
        'm170 170l70 70'
      )
    })
  })
})
