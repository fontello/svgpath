'use strict'

var SPECIAL_SPACES = [
  0x1680, 0x180E, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006,
  0x2007, 0x2008, 0x2009, 0x200A, 0x202F, 0x205F, 0x3000, 0xFEFF
]

function isSpace (ch) {
  return (ch === 0x0A) || (ch === 0x0D) || (ch === 0x2028) || (ch === 0x2029) || // Line terminators
    // White spaces
    (ch === 0x20) || (ch === 0x09) || (ch === 0x0B) || (ch === 0x0C) || (ch === 0xA0) ||
    (ch >= 0x1680 && SPECIAL_SPACES.indexOf(ch) >= 0)
}

function paramCount (code) {
  switch (code | 0x20) {
    case 0x7A/* z */:
      return 0
    case 0x68/* h */:
    case 0x76/* v */:
      return 1
    case 0x6C/* l */:
    case 0x6D/* m */:
    case 0x74/* t */:
      return 2
    case 0x71/* q */:
    case 0x72/* r */:
    case 0x73/* s */:
      return 4
    case 0x63/* c */:
      return 6
    case 0x61/* a */:
      return 7
  }
  return -1
}

function isArc (code) {
  return (code | 0x20) === 0x61
}

function isDigit (code) {
  return (code >= 48 && code <= 57)   // 0..9
}

function isDigitStart (code) {
  return (code >= 48 && code <= 57) || /* 0..9 */
          code === 0x2B || /* + */
          code === 0x2D || /* - */
          code === 0x2E   /* . */
}

function State (path) {
  this.index = 0
  this.path = path
  this.max = path.length
  this.result = []
  this.param = 0.0
  this.err = ''
}

function skipSpaces (state) {
  while (state.index < state.max && isSpace(state.path.charCodeAt(state.index))) {
    state.index++
  }
}

function scanFlag (state) {
  var ch = (state.index < state.max) ? state.path.charCodeAt(state.index) : 0

  if (ch === 0x30/* 0 */) {
    state.param = 0
    state.index++
    return
  }

  if (ch === 0x31/* 1 */) {
    state.param = 1
    state.index++
    return
  }

  state.err = 'SvgPath: arc flag can be 0 or 1 only (at pos ' + state.index + ')'
}

function scanParam (state) {
  var start = state.index
  var index = start
  var max = state.max
  var zeroFirst = false
  var hasCeiling = false
  var hasDecimal = false
  var hasDot = false
  var ch

  if (index >= max) {
    state.err = 'SvgPath: missed param (at pos ' + index + ')'
    return
  }
  ch = state.path.charCodeAt(index)

  if (ch === 0x2B/* + */ || ch === 0x2D/* - */) {
    index++
    ch = (index < max) ? state.path.charCodeAt(index) : 0
  }

  // This logic is shamelessly borrowed from Esprima
  // https://github.com/ariya/esprimas
  //
  if (!isDigit(ch) && ch !== 0x2E/* . */) {
    state.err = 'SvgPath: param should start with 0..9 or `.` (at pos ' + index + ')'
    return
  }

  if (ch !== 0x2E/* . */) {
    zeroFirst = (ch === 0x30/* 0 */)
    index++
    hasCeiling = true

    ch = (index < max) ? state.path.charCodeAt(index) : 0

    if (zeroFirst && index < max) {
      // decimal number starts with '0' such as '09' is illegal.
      if (ch && isDigit(ch)) {
        state.err = 'SvgPath: numbers started with `0` such as `09` are illegal (at pos ' + start + ')'
        return
      }
    }

    while (index < max && isDigit(state.path.charCodeAt(index))) {
      index++
      hasCeiling = true
    }
    ch = (index < max) ? state.path.charCodeAt(index) : 0
  }

  if (ch === 0x2E/* . */) {
    hasDot = true
    index++
    while (index < max && isDigit(state.path.charCodeAt(index))) {
      index++
      hasDecimal = true
    }
    ch = (index < max) ? state.path.charCodeAt(index) : 0
  }

  if (ch === 0x65/* e */ || ch === 0x45/* E */) {
    if (hasDot && !hasCeiling && !hasDecimal) {
      state.err = 'SvgPath: invalid float exponent (at pos ' + index + ')'
      return
    }

    index++

    ch = (index < max) ? state.path.charCodeAt(index) : 0
    if (ch === 0x2B/* + */ || ch === 0x2D/* - */) {
      index++
    }
    if (index < max && isDigit(state.path.charCodeAt(index))) {
      while (index < max && isDigit(state.path.charCodeAt(index))) {
        index++
      }
    } else {
      state.err = 'SvgPath: invalid float exponent (at pos ' + index + ')'
      return
    }
  }

  state.index = index
  state.param = parseFloat(state.path.slice(start, index)) + 0.0

  if (!isFinite(state.param)) {
    state.err = 'SvgPath: invalid number (at pos ' + start + ')'
  }
}

// Read one group of parameters. Return true if another group is expected.
function scanParams (state, segment, pos, count) {
  var is_arc = isArc(segment[0].charCodeAt(0))
  var ch, comma_found

  for (var i = count; i > 0; i--) {
    if (is_arc && (i === 3 || i === 4)) scanFlag(state)
    else scanParam(state)

    if (state.err.length) return false
    segment[pos++] = state.param

    skipSpaces(state)
    ch = (state.index < state.max) ? state.path.charCodeAt(state.index) : 0
    comma_found = ch === 0x2C/* , */
    if (comma_found) {
      state.index++
      skipSpaces(state)
    }
  }

  // A comma requires another parameter, even at the end of the path.
  return comma_found || isDigitStart(ch)
}

function scanSegment (state) {
  var cmd = state.path[state.index]
  var code = state.path.charCodeAt(state.index)
  var count = paramCount(code)
  var segment, more

  if (count < 0) {
    state.err = 'SvgPath: bad command ' + cmd + ' (at pos ' + state.index + ')'
    return
  }

  state.index++
  skipSpaces(state)

  if (!count) {
    // Z
    state.result.push([cmd])
    return
  }

  // R keeps all its parameters in one segment, even on error.
  if ((code | 0x20) === 0x72/* r */) {
    segment = [cmd]
    do {
      more = scanParams(state, segment, segment.length, count)
    } while (more)
    state.result.push(segment)
    return
  }

  do {
    segment = new Array(count + 1)
    segment[0] = cmd
    more = scanParams(state, segment, 1, count)
    if (state.err.length) return
    state.result.push(segment)

    // Extra coordinate pairs after M/m are implicit L/l commands.
    if (code === 0x4D/* M */) cmd = 'L'
    if (code === 0x6D/* m */) cmd = 'l'
  } while (more)
}

/* Returns array of segments:
 *
 * [
 *   [ command, coord1, coord2, ... ]
 * ]
 */
module.exports = function pathParse (svgPath) {
  var state = new State(svgPath)
  var max = state.max

  skipSpaces(state)

  while (state.index < max && !state.err.length) {
    scanSegment(state)
  }

  if (state.result.length) {
    if ((state.result[0][0].charCodeAt(0) | 0x20) !== 0x6D/* m */) {
      state.err = 'SvgPath: string should start with `M` or `m`'
      state.result = []
    } else {
      state.result[0][0] = 'M'
    }
  }

  return {
    err: state.err,
    segments: state.result
  }
}
