// ==UserScript==
// @name         Mispell Anywhere
// @namespace    https://github.com/Gardamuse/mispell
// @version      2.0.0
// @description  Apply mispell bimbofication to page text and inputs on any site.
// @match        *://*/*
// @run-at       document-idle
// @grant        none
// @license      MIT
// ==/UserScript==

/******/ (() => { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 127
(module) {

/* global define */

(function (root, pluralize) {
  /* istanbul ignore else */
  if (true) {
    // Node.
    module.exports = pluralize();
  } else // removed by dead control flow
{}
})(this, function () {
  // Rule storage - pluralize and singularize need to be run sequentially,
  // while other rules can be optimized using an object for instant lookups.
  var pluralRules = [];
  var singularRules = [];
  var uncountables = {};
  var irregularPlurals = {};
  var irregularSingles = {};

  /**
   * Sanitize a pluralization rule to a usable regular expression.
   *
   * @param  {(RegExp|string)} rule
   * @return {RegExp}
   */
  function sanitizeRule (rule) {
    if (typeof rule === 'string') {
      return new RegExp('^' + rule + '$', 'i');
    }

    return rule;
  }

  /**
   * Pass in a word token to produce a function that can replicate the case on
   * another word.
   *
   * @param  {string}   word
   * @param  {string}   token
   * @return {Function}
   */
  function restoreCase (word, token) {
    // Tokens are an exact match.
    if (word === token) return token;

    // Lower cased words. E.g. "hello".
    if (word === word.toLowerCase()) return token.toLowerCase();

    // Upper cased words. E.g. "WHISKY".
    if (word === word.toUpperCase()) return token.toUpperCase();

    // Title cased words. E.g. "Title".
    if (word[0] === word[0].toUpperCase()) {
      return token.charAt(0).toUpperCase() + token.substr(1).toLowerCase();
    }

    // Lower cased words. E.g. "test".
    return token.toLowerCase();
  }

  /**
   * Interpolate a regexp string.
   *
   * @param  {string} str
   * @param  {Array}  args
   * @return {string}
   */
  function interpolate (str, args) {
    return str.replace(/\$(\d{1,2})/g, function (match, index) {
      return args[index] || '';
    });
  }

  /**
   * Replace a word using a rule.
   *
   * @param  {string} word
   * @param  {Array}  rule
   * @return {string}
   */
  function replace (word, rule) {
    return word.replace(rule[0], function (match, index) {
      var result = interpolate(rule[1], arguments);

      if (match === '') {
        return restoreCase(word[index - 1], result);
      }

      return restoreCase(match, result);
    });
  }

  /**
   * Sanitize a word by passing in the word and sanitization rules.
   *
   * @param  {string}   token
   * @param  {string}   word
   * @param  {Array}    rules
   * @return {string}
   */
  function sanitizeWord (token, word, rules) {
    // Empty string or doesn't need fixing.
    if (!token.length || uncountables.hasOwnProperty(token)) {
      return word;
    }

    var len = rules.length;

    // Iterate over the sanitization rules and use the first one to match.
    while (len--) {
      var rule = rules[len];

      if (rule[0].test(word)) return replace(word, rule);
    }

    return word;
  }

  /**
   * Replace a word with the updated word.
   *
   * @param  {Object}   replaceMap
   * @param  {Object}   keepMap
   * @param  {Array}    rules
   * @return {Function}
   */
  function replaceWord (replaceMap, keepMap, rules) {
    return function (word) {
      // Get the correct token and case restoration functions.
      var token = word.toLowerCase();

      // Check against the keep object map.
      if (keepMap.hasOwnProperty(token)) {
        return restoreCase(word, token);
      }

      // Check against the replacement map for a direct word replacement.
      if (replaceMap.hasOwnProperty(token)) {
        return restoreCase(word, replaceMap[token]);
      }

      // Run all the rules against the word.
      return sanitizeWord(token, word, rules);
    };
  }

  /**
   * Check if a word is part of the map.
   */
  function checkWord (replaceMap, keepMap, rules, bool) {
    return function (word) {
      var token = word.toLowerCase();

      if (keepMap.hasOwnProperty(token)) return true;
      if (replaceMap.hasOwnProperty(token)) return false;

      return sanitizeWord(token, token, rules) === token;
    };
  }

  /**
   * Pluralize or singularize a word based on the passed in count.
   *
   * @param  {string}  word      The word to pluralize
   * @param  {number}  count     How many of the word exist
   * @param  {boolean} inclusive Whether to prefix with the number (e.g. 3 ducks)
   * @return {string}
   */
  function pluralize (word, count, inclusive) {
    var pluralized = count === 1
      ? pluralize.singular(word) : pluralize.plural(word);

    return (inclusive ? count + ' ' : '') + pluralized;
  }

  /**
   * Pluralize a word.
   *
   * @type {Function}
   */
  pluralize.plural = replaceWord(
    irregularSingles, irregularPlurals, pluralRules
  );

  /**
   * Check if a word is plural.
   *
   * @type {Function}
   */
  pluralize.isPlural = checkWord(
    irregularSingles, irregularPlurals, pluralRules
  );

  /**
   * Singularize a word.
   *
   * @type {Function}
   */
  pluralize.singular = replaceWord(
    irregularPlurals, irregularSingles, singularRules
  );

  /**
   * Check if a word is singular.
   *
   * @type {Function}
   */
  pluralize.isSingular = checkWord(
    irregularPlurals, irregularSingles, singularRules
  );

  /**
   * Add a pluralization rule to the collection.
   *
   * @param {(string|RegExp)} rule
   * @param {string}          replacement
   */
  pluralize.addPluralRule = function (rule, replacement) {
    pluralRules.push([sanitizeRule(rule), replacement]);
  };

  /**
   * Add a singularization rule to the collection.
   *
   * @param {(string|RegExp)} rule
   * @param {string}          replacement
   */
  pluralize.addSingularRule = function (rule, replacement) {
    singularRules.push([sanitizeRule(rule), replacement]);
  };

  /**
   * Add an uncountable word rule.
   *
   * @param {(string|RegExp)} word
   */
  pluralize.addUncountableRule = function (word) {
    if (typeof word === 'string') {
      uncountables[word.toLowerCase()] = true;
      return;
    }

    // Set singular and plural references for the word.
    pluralize.addPluralRule(word, '$0');
    pluralize.addSingularRule(word, '$0');
  };

  /**
   * Add an irregular word definition.
   *
   * @param {string} single
   * @param {string} plural
   */
  pluralize.addIrregularRule = function (single, plural) {
    plural = plural.toLowerCase();
    single = single.toLowerCase();

    irregularSingles[single] = plural;
    irregularPlurals[plural] = single;
  };

  /**
   * Irregular rules.
   */
  [
    // Pronouns.
    ['I', 'we'],
    ['me', 'us'],
    ['he', 'they'],
    ['she', 'they'],
    ['them', 'them'],
    ['myself', 'ourselves'],
    ['yourself', 'yourselves'],
    ['itself', 'themselves'],
    ['herself', 'themselves'],
    ['himself', 'themselves'],
    ['themself', 'themselves'],
    ['is', 'are'],
    ['was', 'were'],
    ['has', 'have'],
    ['this', 'these'],
    ['that', 'those'],
    // Words ending in with a consonant and `o`.
    ['echo', 'echoes'],
    ['dingo', 'dingoes'],
    ['volcano', 'volcanoes'],
    ['tornado', 'tornadoes'],
    ['torpedo', 'torpedoes'],
    // Ends with `us`.
    ['genus', 'genera'],
    ['viscus', 'viscera'],
    // Ends with `ma`.
    ['stigma', 'stigmata'],
    ['stoma', 'stomata'],
    ['dogma', 'dogmata'],
    ['lemma', 'lemmata'],
    ['schema', 'schemata'],
    ['anathema', 'anathemata'],
    // Other irregular rules.
    ['ox', 'oxen'],
    ['axe', 'axes'],
    ['die', 'dice'],
    ['yes', 'yeses'],
    ['foot', 'feet'],
    ['eave', 'eaves'],
    ['goose', 'geese'],
    ['tooth', 'teeth'],
    ['quiz', 'quizzes'],
    ['human', 'humans'],
    ['proof', 'proofs'],
    ['carve', 'carves'],
    ['valve', 'valves'],
    ['looey', 'looies'],
    ['thief', 'thieves'],
    ['groove', 'grooves'],
    ['pickaxe', 'pickaxes'],
    ['passerby', 'passersby']
  ].forEach(function (rule) {
    return pluralize.addIrregularRule(rule[0], rule[1]);
  });

  /**
   * Pluralization rules.
   */
  [
    [/s?$/i, 's'],
    [/[^\u0000-\u007F]$/i, '$0'],
    [/([^aeiou]ese)$/i, '$1'],
    [/(ax|test)is$/i, '$1es'],
    [/(alias|[^aou]us|t[lm]as|gas|ris)$/i, '$1es'],
    [/(e[mn]u)s?$/i, '$1s'],
    [/([^l]ias|[aeiou]las|[ejzr]as|[iu]am)$/i, '$1'],
    [/(alumn|syllab|vir|radi|nucle|fung|cact|stimul|termin|bacill|foc|uter|loc|strat)(?:us|i)$/i, '$1i'],
    [/(alumn|alg|vertebr)(?:a|ae)$/i, '$1ae'],
    [/(seraph|cherub)(?:im)?$/i, '$1im'],
    [/(her|at|gr)o$/i, '$1oes'],
    [/(agend|addend|millenni|dat|extrem|bacteri|desiderat|strat|candelabr|errat|ov|symposi|curricul|automat|quor)(?:a|um)$/i, '$1a'],
    [/(apheli|hyperbat|periheli|asyndet|noumen|phenomen|criteri|organ|prolegomen|hedr|automat)(?:a|on)$/i, '$1a'],
    [/sis$/i, 'ses'],
    [/(?:(kni|wi|li)fe|(ar|l|ea|eo|oa|hoo)f)$/i, '$1$2ves'],
    [/([^aeiouy]|qu)y$/i, '$1ies'],
    [/([^ch][ieo][ln])ey$/i, '$1ies'],
    [/(x|ch|ss|sh|zz)$/i, '$1es'],
    [/(matr|cod|mur|sil|vert|ind|append)(?:ix|ex)$/i, '$1ices'],
    [/\b((?:tit)?m|l)(?:ice|ouse)$/i, '$1ice'],
    [/(pe)(?:rson|ople)$/i, '$1ople'],
    [/(child)(?:ren)?$/i, '$1ren'],
    [/eaux$/i, '$0'],
    [/m[ae]n$/i, 'men'],
    ['thou', 'you']
  ].forEach(function (rule) {
    return pluralize.addPluralRule(rule[0], rule[1]);
  });

  /**
   * Singularization rules.
   */
  [
    [/s$/i, ''],
    [/(ss)$/i, '$1'],
    [/(wi|kni|(?:after|half|high|low|mid|non|night|[^\w]|^)li)ves$/i, '$1fe'],
    [/(ar|(?:wo|[ae])l|[eo][ao])ves$/i, '$1f'],
    [/ies$/i, 'y'],
    [/\b([pl]|zomb|(?:neck|cross)?t|coll|faer|food|gen|goon|group|lass|talk|goal|cut)ies$/i, '$1ie'],
    [/\b(mon|smil)ies$/i, '$1ey'],
    [/\b((?:tit)?m|l)ice$/i, '$1ouse'],
    [/(seraph|cherub)im$/i, '$1'],
    [/(x|ch|ss|sh|zz|tto|go|cho|alias|[^aou]us|t[lm]as|gas|(?:her|at|gr)o|[aeiou]ris)(?:es)?$/i, '$1'],
    [/(analy|diagno|parenthe|progno|synop|the|empha|cri|ne)(?:sis|ses)$/i, '$1sis'],
    [/(movie|twelve|abuse|e[mn]u)s$/i, '$1'],
    [/(test)(?:is|es)$/i, '$1is'],
    [/(alumn|syllab|vir|radi|nucle|fung|cact|stimul|termin|bacill|foc|uter|loc|strat)(?:us|i)$/i, '$1us'],
    [/(agend|addend|millenni|dat|extrem|bacteri|desiderat|strat|candelabr|errat|ov|symposi|curricul|quor)a$/i, '$1um'],
    [/(apheli|hyperbat|periheli|asyndet|noumen|phenomen|criteri|organ|prolegomen|hedr|automat)a$/i, '$1on'],
    [/(alumn|alg|vertebr)ae$/i, '$1a'],
    [/(cod|mur|sil|vert|ind)ices$/i, '$1ex'],
    [/(matr|append)ices$/i, '$1ix'],
    [/(pe)(rson|ople)$/i, '$1rson'],
    [/(child)ren$/i, '$1'],
    [/(eau)x?$/i, '$1'],
    [/men$/i, 'man']
  ].forEach(function (rule) {
    return pluralize.addSingularRule(rule[0], rule[1]);
  });

  /**
   * Uncountable rules.
   */
  [
    // Singular words with no plurals.
    'adulthood',
    'advice',
    'agenda',
    'aid',
    'aircraft',
    'alcohol',
    'ammo',
    'analytics',
    'anime',
    'athletics',
    'audio',
    'bison',
    'blood',
    'bream',
    'buffalo',
    'butter',
    'carp',
    'cash',
    'chassis',
    'chess',
    'clothing',
    'cod',
    'commerce',
    'cooperation',
    'corps',
    'debris',
    'diabetes',
    'digestion',
    'elk',
    'energy',
    'equipment',
    'excretion',
    'expertise',
    'firmware',
    'flounder',
    'fun',
    'gallows',
    'garbage',
    'graffiti',
    'hardware',
    'headquarters',
    'health',
    'herpes',
    'highjinks',
    'homework',
    'housework',
    'information',
    'jeans',
    'justice',
    'kudos',
    'labour',
    'literature',
    'machinery',
    'mackerel',
    'mail',
    'media',
    'mews',
    'moose',
    'music',
    'mud',
    'manga',
    'news',
    'only',
    'personnel',
    'pike',
    'plankton',
    'pliers',
    'police',
    'pollution',
    'premises',
    'rain',
    'research',
    'rice',
    'salmon',
    'scissors',
    'series',
    'sewage',
    'shambles',
    'shrimp',
    'software',
    'species',
    'staff',
    'swine',
    'tennis',
    'traffic',
    'transportation',
    'trout',
    'tuna',
    'wealth',
    'welfare',
    'whiting',
    'wildebeest',
    'wildlife',
    'you',
    /pok[eé]mon$/i,
    // Regexes.
    /[^aeiou]ese$/i, // "chinese", "japanese"
    /deer$/i, // "deer", "reindeer"
    /fish$/i, // "fish", "blowfish", "angelfish"
    /measles$/i,
    /o[iu]s$/i, // "carnivorous"
    /pox$/i, // "chickpox", "smallpox"
    /sheep$/i
  ].forEach(pluralize.addUncountableRule);

  return pluralize;
});


/***/ },

/***/ 391
(module, __unused_webpack_exports, __webpack_require__) {

// A library of seedable RNGs implemented in Javascript.
//
// Usage:
//
// var seedrandom = require('seedrandom');
// var random = seedrandom(1); // or any seed.
// var x = random();       // 0 <= x < 1.  Every bit is random.
// var x = random.quick(); // 0 <= x < 1.  32 bits of randomness.

// alea, a 53-bit multiply-with-carry generator by Johannes Baagøe.
// Period: ~2^116
// Reported to pass all BigCrush tests.
var alea = __webpack_require__(180);

// xor128, a pure xor-shift generator by George Marsaglia.
// Period: 2^128-1.
// Reported to fail: MatrixRank and LinearComp.
var xor128 = __webpack_require__(181);

// xorwow, George Marsaglia's 160-bit xor-shift combined plus weyl.
// Period: 2^192-2^32
// Reported to fail: CollisionOver, SimpPoker, and LinearComp.
var xorwow = __webpack_require__(31);

// xorshift7, by François Panneton and Pierre L'ecuyer, takes
// a different approach: it adds robustness by allowing more shifts
// than Marsaglia's original three.  It is a 7-shift generator
// with 256 bits, that passes BigCrush with no systmatic failures.
// Period 2^256-1.
// No systematic BigCrush failures reported.
var xorshift7 = __webpack_require__(67);

// xor4096, by Richard Brent, is a 4096-bit xor-shift with a
// very long period that also adds a Weyl generator. It also passes
// BigCrush with no systematic failures.  Its long period may
// be useful if you have many generators and need to avoid
// collisions.
// Period: 2^4128-2^32.
// No systematic BigCrush failures reported.
var xor4096 = __webpack_require__(833);

// Tyche-i, by Samuel Neves and Filipe Araujo, is a bit-shifting random
// number generator derived from ChaCha, a modern stream cipher.
// https://eden.dei.uc.pt/~sneves/pubs/2011-snfa2.pdf
// Period: ~2^127
// No systematic BigCrush failures reported.
var tychei = __webpack_require__(717);

// The original ARC4-based prng included in this library.
// Period: ~2^1600
var sr = __webpack_require__(801);

sr.alea = alea;
sr.xor128 = xor128;
sr.xorwow = xorwow;
sr.xorshift7 = xorshift7;
sr.xor4096 = xor4096;
sr.tychei = tychei;

module.exports = sr;


/***/ },

/***/ 180
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;// A port of an algorithm by Johannes Baagøe <baagoe@baagoe.com>, 2010
// http://baagoe.com/en/RandomMusings/javascript/
// https://github.com/nquinlan/better-random-numbers-for-javascript-mirror
// Original work is under MIT license -

// Copyright (C) 2010 by Johannes Baagøe <baagoe@baagoe.org>
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.



(function(global, module, define) {

function Alea(seed) {
  var me = this, mash = Mash();

  me.next = function() {
    var t = 2091639 * me.s0 + me.c * 2.3283064365386963e-10; // 2^-32
    me.s0 = me.s1;
    me.s1 = me.s2;
    return me.s2 = t - (me.c = t | 0);
  };

  // Apply the seeding algorithm from Baagoe.
  me.c = 1;
  me.s0 = mash(' ');
  me.s1 = mash(' ');
  me.s2 = mash(' ');
  me.s0 -= mash(seed);
  if (me.s0 < 0) { me.s0 += 1; }
  me.s1 -= mash(seed);
  if (me.s1 < 0) { me.s1 += 1; }
  me.s2 -= mash(seed);
  if (me.s2 < 0) { me.s2 += 1; }
  mash = null;
}

function copy(f, t) {
  t.c = f.c;
  t.s0 = f.s0;
  t.s1 = f.s1;
  t.s2 = f.s2;
  return t;
}

function impl(seed, opts) {
  var xg = new Alea(seed),
      state = opts && opts.state,
      prng = xg.next;
  prng.int32 = function() { return (xg.next() * 0x100000000) | 0; }
  prng.double = function() {
    return prng() + (prng() * 0x200000 | 0) * 1.1102230246251565e-16; // 2^-53
  };
  prng.quick = prng;
  if (state) {
    if (typeof(state) == 'object') copy(state, xg);
    prng.state = function() { return copy(xg, {}); }
  }
  return prng;
}

function Mash() {
  var n = 0xefc8249d;

  var mash = function(data) {
    data = String(data);
    for (var i = 0; i < data.length; i++) {
      n += data.charCodeAt(i);
      var h = 0.02519603282416938 * n;
      n = h >>> 0;
      h -= n;
      h *= n;
      n = h >>> 0;
      h -= n;
      n += h * 0x100000000; // 2^32
    }
    return (n >>> 0) * 2.3283064365386963e-10; // 2^-32
  };

  return mash;
}


if (module && module.exports) {
  module.exports = impl;
} else if (__webpack_require__.amdD && __webpack_require__.amdO) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return impl; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else {
  this.alea = impl;
}

})(
  this,
   true && module,    // present in node.js
  __webpack_require__.amdD   // present with an AMD loader
);




/***/ },

/***/ 717
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;// A Javascript implementaion of the "Tyche-i" prng algorithm by
// Samuel Neves and Filipe Araujo.
// See https://eden.dei.uc.pt/~sneves/pubs/2011-snfa2.pdf

(function(global, module, define) {

function XorGen(seed) {
  var me = this, strseed = '';

  // Set up generator function.
  me.next = function() {
    var b = me.b, c = me.c, d = me.d, a = me.a;
    b = (b << 25) ^ (b >>> 7) ^ c;
    c = (c - d) | 0;
    d = (d << 24) ^ (d >>> 8) ^ a;
    a = (a - b) | 0;
    me.b = b = (b << 20) ^ (b >>> 12) ^ c;
    me.c = c = (c - d) | 0;
    me.d = (d << 16) ^ (c >>> 16) ^ a;
    return me.a = (a - b) | 0;
  };

  /* The following is non-inverted tyche, which has better internal
   * bit diffusion, but which is about 25% slower than tyche-i in JS.
  me.next = function() {
    var a = me.a, b = me.b, c = me.c, d = me.d;
    a = (me.a + me.b | 0) >>> 0;
    d = me.d ^ a; d = d << 16 ^ d >>> 16;
    c = me.c + d | 0;
    b = me.b ^ c; b = b << 12 ^ d >>> 20;
    me.a = a = a + b | 0;
    d = d ^ a; me.d = d = d << 8 ^ d >>> 24;
    me.c = c = c + d | 0;
    b = b ^ c;
    return me.b = (b << 7 ^ b >>> 25);
  }
  */

  me.a = 0;
  me.b = 0;
  me.c = 2654435769 | 0;
  me.d = 1367130551;

  if (seed === Math.floor(seed)) {
    // Integer seed.
    me.a = (seed / 0x100000000) | 0;
    me.b = seed | 0;
  } else {
    // String seed.
    strseed += seed;
  }

  // Mix in string seed, then discard an initial batch of 64 values.
  for (var k = 0; k < strseed.length + 20; k++) {
    me.b ^= strseed.charCodeAt(k) | 0;
    me.next();
  }
}

function copy(f, t) {
  t.a = f.a;
  t.b = f.b;
  t.c = f.c;
  t.d = f.d;
  return t;
};

function impl(seed, opts) {
  var xg = new XorGen(seed),
      state = opts && opts.state,
      prng = function() { return (xg.next() >>> 0) / 0x100000000; };
  prng.double = function() {
    do {
      var top = xg.next() >>> 11,
          bot = (xg.next() >>> 0) / 0x100000000,
          result = (top + bot) / (1 << 21);
    } while (result === 0);
    return result;
  };
  prng.int32 = xg.next;
  prng.quick = prng;
  if (state) {
    if (typeof(state) == 'object') copy(state, xg);
    prng.state = function() { return copy(xg, {}); }
  }
  return prng;
}

if (module && module.exports) {
  module.exports = impl;
} else if (__webpack_require__.amdD && __webpack_require__.amdO) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return impl; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else {
  this.tychei = impl;
}

})(
  this,
   true && module,    // present in node.js
  __webpack_require__.amdD   // present with an AMD loader
);




/***/ },

/***/ 181
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;// A Javascript implementaion of the "xor128" prng algorithm by
// George Marsaglia.  See http://www.jstatsoft.org/v08/i14/paper

(function(global, module, define) {

function XorGen(seed) {
  var me = this, strseed = '';

  me.x = 0;
  me.y = 0;
  me.z = 0;
  me.w = 0;

  // Set up generator function.
  me.next = function() {
    var t = me.x ^ (me.x << 11);
    me.x = me.y;
    me.y = me.z;
    me.z = me.w;
    return me.w ^= (me.w >>> 19) ^ t ^ (t >>> 8);
  };

  if (seed === (seed | 0)) {
    // Integer seed.
    me.x = seed;
  } else {
    // String seed.
    strseed += seed;
  }

  // Mix in string seed, then discard an initial batch of 64 values.
  for (var k = 0; k < strseed.length + 64; k++) {
    me.x ^= strseed.charCodeAt(k) | 0;
    me.next();
  }
}

function copy(f, t) {
  t.x = f.x;
  t.y = f.y;
  t.z = f.z;
  t.w = f.w;
  return t;
}

function impl(seed, opts) {
  var xg = new XorGen(seed),
      state = opts && opts.state,
      prng = function() { return (xg.next() >>> 0) / 0x100000000; };
  prng.double = function() {
    do {
      var top = xg.next() >>> 11,
          bot = (xg.next() >>> 0) / 0x100000000,
          result = (top + bot) / (1 << 21);
    } while (result === 0);
    return result;
  };
  prng.int32 = xg.next;
  prng.quick = prng;
  if (state) {
    if (typeof(state) == 'object') copy(state, xg);
    prng.state = function() { return copy(xg, {}); }
  }
  return prng;
}

if (module && module.exports) {
  module.exports = impl;
} else if (__webpack_require__.amdD && __webpack_require__.amdO) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return impl; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else {
  this.xor128 = impl;
}

})(
  this,
   true && module,    // present in node.js
  __webpack_require__.amdD   // present with an AMD loader
);




/***/ },

/***/ 833
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;// A Javascript implementaion of Richard Brent's Xorgens xor4096 algorithm.
//
// This fast non-cryptographic random number generator is designed for
// use in Monte-Carlo algorithms. It combines a long-period xorshift
// generator with a Weyl generator, and it passes all common batteries
// of stasticial tests for randomness while consuming only a few nanoseconds
// for each prng generated.  For background on the generator, see Brent's
// paper: "Some long-period random number generators using shifts and xors."
// http://arxiv.org/pdf/1004.3115v1.pdf
//
// Usage:
//
// var xor4096 = require('xor4096');
// random = xor4096(1);                        // Seed with int32 or string.
// assert.equal(random(), 0.1520436450538547); // (0, 1) range, 53 bits.
// assert.equal(random.int32(), 1806534897);   // signed int32, 32 bits.
//
// For nonzero numeric keys, this impelementation provides a sequence
// identical to that by Brent's xorgens 3 implementaion in C.  This
// implementation also provides for initalizing the generator with
// string seeds, or for saving and restoring the state of the generator.
//
// On Chrome, this prng benchmarks about 2.1 times slower than
// Javascript's built-in Math.random().

(function(global, module, define) {

function XorGen(seed) {
  var me = this;

  // Set up generator function.
  me.next = function() {
    var w = me.w,
        X = me.X, i = me.i, t, v;
    // Update Weyl generator.
    me.w = w = (w + 0x61c88647) | 0;
    // Update xor generator.
    v = X[(i + 34) & 127];
    t = X[i = ((i + 1) & 127)];
    v ^= v << 13;
    t ^= t << 17;
    v ^= v >>> 15;
    t ^= t >>> 12;
    // Update Xor generator array state.
    v = X[i] = v ^ t;
    me.i = i;
    // Result is the combination.
    return (v + (w ^ (w >>> 16))) | 0;
  };

  function init(me, seed) {
    var t, v, i, j, w, X = [], limit = 128;
    if (seed === (seed | 0)) {
      // Numeric seeds initialize v, which is used to generates X.
      v = seed;
      seed = null;
    } else {
      // String seeds are mixed into v and X one character at a time.
      seed = seed + '\0';
      v = 0;
      limit = Math.max(limit, seed.length);
    }
    // Initialize circular array and weyl value.
    for (i = 0, j = -32; j < limit; ++j) {
      // Put the unicode characters into the array, and shuffle them.
      if (seed) v ^= seed.charCodeAt((j + 32) % seed.length);
      // After 32 shuffles, take v as the starting w value.
      if (j === 0) w = v;
      v ^= v << 10;
      v ^= v >>> 15;
      v ^= v << 4;
      v ^= v >>> 13;
      if (j >= 0) {
        w = (w + 0x61c88647) | 0;     // Weyl.
        t = (X[j & 127] ^= (v + w));  // Combine xor and weyl to init array.
        i = (0 == t) ? i + 1 : 0;     // Count zeroes.
      }
    }
    // We have detected all zeroes; make the key nonzero.
    if (i >= 128) {
      X[(seed && seed.length || 0) & 127] = -1;
    }
    // Run the generator 512 times to further mix the state before using it.
    // Factoring this as a function slows the main generator, so it is just
    // unrolled here.  The weyl generator is not advanced while warming up.
    i = 127;
    for (j = 4 * 128; j > 0; --j) {
      v = X[(i + 34) & 127];
      t = X[i = ((i + 1) & 127)];
      v ^= v << 13;
      t ^= t << 17;
      v ^= v >>> 15;
      t ^= t >>> 12;
      X[i] = v ^ t;
    }
    // Storing state as object members is faster than using closure variables.
    me.w = w;
    me.X = X;
    me.i = i;
  }

  init(me, seed);
}

function copy(f, t) {
  t.i = f.i;
  t.w = f.w;
  t.X = f.X.slice();
  return t;
};

function impl(seed, opts) {
  if (seed == null) seed = +(new Date);
  var xg = new XorGen(seed),
      state = opts && opts.state,
      prng = function() { return (xg.next() >>> 0) / 0x100000000; };
  prng.double = function() {
    do {
      var top = xg.next() >>> 11,
          bot = (xg.next() >>> 0) / 0x100000000,
          result = (top + bot) / (1 << 21);
    } while (result === 0);
    return result;
  };
  prng.int32 = xg.next;
  prng.quick = prng;
  if (state) {
    if (state.X) copy(state, xg);
    prng.state = function() { return copy(xg, {}); }
  }
  return prng;
}

if (module && module.exports) {
  module.exports = impl;
} else if (__webpack_require__.amdD && __webpack_require__.amdO) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return impl; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else {
  this.xor4096 = impl;
}

})(
  this,                                     // window object or global
   true && module,    // present in node.js
  __webpack_require__.amdD   // present with an AMD loader
);


/***/ },

/***/ 67
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;// A Javascript implementaion of the "xorshift7" algorithm by
// François Panneton and Pierre L'ecuyer:
// "On the Xorgshift Random Number Generators"
// http://saluc.engr.uconn.edu/refs/crypto/rng/panneton05onthexorshift.pdf

(function(global, module, define) {

function XorGen(seed) {
  var me = this;

  // Set up generator function.
  me.next = function() {
    // Update xor generator.
    var X = me.x, i = me.i, t, v, w;
    t = X[i]; t ^= (t >>> 7); v = t ^ (t << 24);
    t = X[(i + 1) & 7]; v ^= t ^ (t >>> 10);
    t = X[(i + 3) & 7]; v ^= t ^ (t >>> 3);
    t = X[(i + 4) & 7]; v ^= t ^ (t << 7);
    t = X[(i + 7) & 7]; t = t ^ (t << 13); v ^= t ^ (t << 9);
    X[i] = v;
    me.i = (i + 1) & 7;
    return v;
  };

  function init(me, seed) {
    var j, w, X = [];

    if (seed === (seed | 0)) {
      // Seed state array using a 32-bit integer.
      w = X[0] = seed;
    } else {
      // Seed state using a string.
      seed = '' + seed;
      for (j = 0; j < seed.length; ++j) {
        X[j & 7] = (X[j & 7] << 15) ^
            (seed.charCodeAt(j) + X[(j + 1) & 7] << 13);
      }
    }
    // Enforce an array length of 8, not all zeroes.
    while (X.length < 8) X.push(0);
    for (j = 0; j < 8 && X[j] === 0; ++j);
    if (j == 8) w = X[7] = -1; else w = X[j];

    me.x = X;
    me.i = 0;

    // Discard an initial 256 values.
    for (j = 256; j > 0; --j) {
      me.next();
    }
  }

  init(me, seed);
}

function copy(f, t) {
  t.x = f.x.slice();
  t.i = f.i;
  return t;
}

function impl(seed, opts) {
  if (seed == null) seed = +(new Date);
  var xg = new XorGen(seed),
      state = opts && opts.state,
      prng = function() { return (xg.next() >>> 0) / 0x100000000; };
  prng.double = function() {
    do {
      var top = xg.next() >>> 11,
          bot = (xg.next() >>> 0) / 0x100000000,
          result = (top + bot) / (1 << 21);
    } while (result === 0);
    return result;
  };
  prng.int32 = xg.next;
  prng.quick = prng;
  if (state) {
    if (state.x) copy(state, xg);
    prng.state = function() { return copy(xg, {}); }
  }
  return prng;
}

if (module && module.exports) {
  module.exports = impl;
} else if (__webpack_require__.amdD && __webpack_require__.amdO) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return impl; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else {
  this.xorshift7 = impl;
}

})(
  this,
   true && module,    // present in node.js
  __webpack_require__.amdD   // present with an AMD loader
);



/***/ },

/***/ 31
(module, exports, __webpack_require__) {

/* module decorator */ module = __webpack_require__.nmd(module);
var __WEBPACK_AMD_DEFINE_RESULT__;// A Javascript implementaion of the "xorwow" prng algorithm by
// George Marsaglia.  See http://www.jstatsoft.org/v08/i14/paper

(function(global, module, define) {

function XorGen(seed) {
  var me = this, strseed = '';

  // Set up generator function.
  me.next = function() {
    var t = (me.x ^ (me.x >>> 2));
    me.x = me.y; me.y = me.z; me.z = me.w; me.w = me.v;
    return (me.d = (me.d + 362437 | 0)) +
       (me.v = (me.v ^ (me.v << 4)) ^ (t ^ (t << 1))) | 0;
  };

  me.x = 0;
  me.y = 0;
  me.z = 0;
  me.w = 0;
  me.v = 0;

  if (seed === (seed | 0)) {
    // Integer seed.
    me.x = seed;
  } else {
    // String seed.
    strseed += seed;
  }

  // Mix in string seed, then discard an initial batch of 64 values.
  for (var k = 0; k < strseed.length + 64; k++) {
    me.x ^= strseed.charCodeAt(k) | 0;
    if (k == strseed.length) {
      me.d = me.x << 10 ^ me.x >>> 4;
    }
    me.next();
  }
}

function copy(f, t) {
  t.x = f.x;
  t.y = f.y;
  t.z = f.z;
  t.w = f.w;
  t.v = f.v;
  t.d = f.d;
  return t;
}

function impl(seed, opts) {
  var xg = new XorGen(seed),
      state = opts && opts.state,
      prng = function() { return (xg.next() >>> 0) / 0x100000000; };
  prng.double = function() {
    do {
      var top = xg.next() >>> 11,
          bot = (xg.next() >>> 0) / 0x100000000,
          result = (top + bot) / (1 << 21);
    } while (result === 0);
    return result;
  };
  prng.int32 = xg.next;
  prng.quick = prng;
  if (state) {
    if (typeof(state) == 'object') copy(state, xg);
    prng.state = function() { return copy(xg, {}); }
  }
  return prng;
}

if (module && module.exports) {
  module.exports = impl;
} else if (__webpack_require__.amdD && __webpack_require__.amdO) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return impl; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else {
  this.xorwow = impl;
}

})(
  this,
   true && module,    // present in node.js
  __webpack_require__.amdD   // present with an AMD loader
);




/***/ },

/***/ 801
(module, exports, __webpack_require__) {

var __WEBPACK_AMD_DEFINE_RESULT__;/*
Copyright 2019 David Bau.

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/

(function (global, pool, math) {
//
// The following constants are related to IEEE 754 limits.
//

var width = 256,        // each RC4 output is 0 <= x < 256
    chunks = 6,         // at least six RC4 outputs for each double
    digits = 52,        // there are 52 significant digits in a double
    rngname = 'random', // rngname: name for Math.random and Math.seedrandom
    startdenom = math.pow(width, chunks),
    significance = math.pow(2, digits),
    overflow = significance * 2,
    mask = width - 1,
    nodecrypto;         // node.js crypto module, initialized at the bottom.

//
// seedrandom()
// This is the seedrandom function described above.
//
function seedrandom(seed, options, callback) {
  var key = [];
  options = (options == true) ? { entropy: true } : (options || {});

  // Flatten the seed string or build one from local entropy if needed.
  var shortseed = mixkey(flatten(
    options.entropy ? [seed, tostring(pool)] :
    (seed == null) ? autoseed() : seed, 3), key);

  // Use the seed to initialize an ARC4 generator.
  var arc4 = new ARC4(key);

  // This function returns a random double in [0, 1) that contains
  // randomness in every bit of the mantissa of the IEEE 754 value.
  var prng = function() {
    var n = arc4.g(chunks),             // Start with a numerator n < 2 ^ 48
        d = startdenom,                 //   and denominator d = 2 ^ 48.
        x = 0;                          //   and no 'extra last byte'.
    while (n < significance) {          // Fill up all significant digits by
      n = (n + x) * width;              //   shifting numerator and
      d *= width;                       //   denominator and generating a
      x = arc4.g(1);                    //   new least-significant-byte.
    }
    while (n >= overflow) {             // To avoid rounding up, before adding
      n /= 2;                           //   last byte, shift everything
      d /= 2;                           //   right using integer math until
      x >>>= 1;                         //   we have exactly the desired bits.
    }
    return (n + x) / d;                 // Form the number within [0, 1).
  };

  prng.int32 = function() { return arc4.g(4) | 0; }
  prng.quick = function() { return arc4.g(4) / 0x100000000; }
  prng.double = prng;

  // Mix the randomness into accumulated entropy.
  mixkey(tostring(arc4.S), pool);

  // Calling convention: what to return as a function of prng, seed, is_math.
  return (options.pass || callback ||
      function(prng, seed, is_math_call, state) {
        if (state) {
          // Load the arc4 state from the given state if it has an S array.
          if (state.S) { copy(state, arc4); }
          // Only provide the .state method if requested via options.state.
          prng.state = function() { return copy(arc4, {}); }
        }

        // If called as a method of Math (Math.seedrandom()), mutate
        // Math.random because that is how seedrandom.js has worked since v1.0.
        if (is_math_call) { math[rngname] = prng; return seed; }

        // Otherwise, it is a newer calling convention, so return the
        // prng directly.
        else return prng;
      })(
  prng,
  shortseed,
  'global' in options ? options.global : (this == math),
  options.state);
}

//
// ARC4
//
// An ARC4 implementation.  The constructor takes a key in the form of
// an array of at most (width) integers that should be 0 <= x < (width).
//
// The g(count) method returns a pseudorandom integer that concatenates
// the next (count) outputs from ARC4.  Its return value is a number x
// that is in the range 0 <= x < (width ^ count).
//
function ARC4(key) {
  var t, keylen = key.length,
      me = this, i = 0, j = me.i = me.j = 0, s = me.S = [];

  // The empty key [] is treated as [0].
  if (!keylen) { key = [keylen++]; }

  // Set up S using the standard key scheduling algorithm.
  while (i < width) {
    s[i] = i++;
  }
  for (i = 0; i < width; i++) {
    s[i] = s[j = mask & (j + key[i % keylen] + (t = s[i]))];
    s[j] = t;
  }

  // The "g" method returns the next (count) outputs as one number.
  (me.g = function(count) {
    // Using instance members instead of closure state nearly doubles speed.
    var t, r = 0,
        i = me.i, j = me.j, s = me.S;
    while (count--) {
      t = s[i = mask & (i + 1)];
      r = r * width + s[mask & ((s[i] = s[j = mask & (j + t)]) + (s[j] = t))];
    }
    me.i = i; me.j = j;
    return r;
    // For robust unpredictability, the function call below automatically
    // discards an initial batch of values.  This is called RC4-drop[256].
    // See http://google.com/search?q=rsa+fluhrer+response&btnI
  })(width);
}

//
// copy()
// Copies internal state of ARC4 to or from a plain object.
//
function copy(f, t) {
  t.i = f.i;
  t.j = f.j;
  t.S = f.S.slice();
  return t;
};

//
// flatten()
// Converts an object tree to nested arrays of strings.
//
function flatten(obj, depth) {
  var result = [], typ = (typeof obj), prop;
  if (depth && typ == 'object') {
    for (prop in obj) {
      try { result.push(flatten(obj[prop], depth - 1)); } catch (e) {}
    }
  }
  return (result.length ? result : typ == 'string' ? obj : obj + '\0');
}

//
// mixkey()
// Mixes a string seed into a key that is an array of integers, and
// returns a shortened string seed that is equivalent to the result key.
//
function mixkey(seed, key) {
  var stringseed = seed + '', smear, j = 0;
  while (j < stringseed.length) {
    key[mask & j] =
      mask & ((smear ^= key[mask & j] * 19) + stringseed.charCodeAt(j++));
  }
  return tostring(key);
}

//
// autoseed()
// Returns an object for autoseeding, using window.crypto and Node crypto
// module if available.
//
function autoseed() {
  try {
    var out;
    if (nodecrypto && (out = nodecrypto.randomBytes)) {
      // The use of 'out' to remember randomBytes makes tight minified code.
      out = out(width);
    } else {
      out = new Uint8Array(width);
      (global.crypto || global.msCrypto).getRandomValues(out);
    }
    return tostring(out);
  } catch (e) {
    var browser = global.navigator,
        plugins = browser && browser.plugins;
    return [+new Date, global, plugins, global.screen, tostring(pool)];
  }
}

//
// tostring()
// Converts an array of charcodes to a string
//
function tostring(a) {
  return String.fromCharCode.apply(0, a);
}

//
// When seedrandom.js is loaded, we immediately mix a few bits
// from the built-in RNG into the entropy pool.  Because we do
// not want to interfere with deterministic PRNG state later,
// seedrandom will not call math.random on its own again after
// initialization.
//
mixkey(math.random(), pool);

//
// Nodejs and AMD support: export the implementation as a module using
// either convention.
//
if ( true && module.exports) {
  module.exports = seedrandom;
  // When in node.js, try using crypto package for autoseeding.
  try {
    nodecrypto = __webpack_require__(234);
  } catch (ex) {}
} else if (true) {
  !(__WEBPACK_AMD_DEFINE_RESULT__ = (function() { return seedrandom; }).call(exports, __webpack_require__, exports, module),
		__WEBPACK_AMD_DEFINE_RESULT__ !== undefined && (module.exports = __WEBPACK_AMD_DEFINE_RESULT__));
} else // removed by dead control flow
{}


// End anonymous scope, and pass initial values.
})(
  // global: `self` in browsers (including strict mode and web workers),
  // otherwise `this` in Node and other environments
  (typeof self !== 'undefined') ? self : this,
  [],     // pool: entropy pool starts empty
  Math    // math: package containing random, pow, and seedrandom
);


/***/ },

/***/ 802
(module, __unused_webpack_exports, __webpack_require__) {

module.exports.dict = __webpack_require__(175)

module.exports.common_words = __webpack_require__(606).list

/***/ },

/***/ 234
() {

/* (ignored) */

/***/ },

/***/ 606
(module) {

"use strict";
module.exports = /*#__PURE__*/JSON.parse('{"list":["the","of","and","to","a","in","for","is","on","that","by","this","with","i","you","it","not","or","be","are","from","at","as","your","all","have","new","more","an","was","we","will","home","can","us","about","if","page","my","has","search","free","but","our","one","other","do","no","information","time","they","site","he","up","may","what","which","their","news","out","use","any","there","see","only","so","his","when","contact","here","business","who","web","also","now","help","get","pm","view","online","c","e","first","am","been","would","how","were","me","s","services","some","these","click","its","like","service","x","than","find","price","date","back","top","people","had","list","name","just","over","state","year","day","into","email","two","health","n","world","re","next","used","go","b","work","last","most","products","music","buy","data","make","them","should","product","system","post","her","city","t","add","policy","number","such","please","available","copyright","support","message","after","best","software","then","jan","good","video","well","d","where","info","rights","public","books","high","school","through","m","each","links","she","review","years","order","very","privacy","book","items","company","r","read","group","sex","need","many","user","said","de","does","set","under","general","research","university","january","mail","full","map","reviews","program","life","know","games","way","days","management","p","part","could","great","united","hotel","real","f","item","international","center","ebay","must","store","travel","comments","made","development","report","off","member","details","line","terms","before","hotels","did","send","right","type","because","local","those","using","results","office","education","national","car","design","take","posted","internet","address","community","within","states","area","want","phone","dvd","shipping","reserved","subject","between","forum","family","l","long","based","w","code","show","o","even","black","check","special","prices","website","index","being","women","much","sign","file","link","open","today","technology","south","case","project","same","pages","uk","version","section","own","found","sports","house","related","security","both","g","county","american","photo","game","members","power","while","care","network","down","computer","systems","three","total","place","end","following","download","h","him","without","per","access","think","north","resources","current","posts","big","media","law","control","water","history","pictures","size","art","personal","since","including","guide","shop","directory","board","location","change","white","text","small","rating","rate","government","children","during","usa","return","students","v","shopping","account","times","sites","level","digital","profile","previous","form","events","love","old","john","main","call","hours","image","department","title","description","non","k","y","insurance","another","why","shall","property","class","cd","still","money","quality","every","listing","content","country","private","little","visit","save","tools","low","reply","customer","december","compare","movies","include","college","value","article","york","man","card","jobs","provide","j","food","source","author","different","press","u","learn","sale","around","print","course","job","canada","process","teen","room","stock","training","too","credit","point","join","science","men","categories","advanced","west","sales","look","english","left","team","estate","box","conditions","select","windows","photos","gay","thread","week","category","note","live","large","gallery","table","register","however","june","october","november","market","library","really","action","start","series","model","features","air","industry","plan","human","provided","tv","yes","required","second","hot","accessories","cost","movie","forums","march","la","september","better","say","questions","july","yahoo","going","medical","test","friend","come","dec","server","pc","study","application","cart","staff","articles","san","feedback","again","play","looking","issues","april","never","users","complete","street","topic","comment","financial","things","working","against","standard","tax","person","below","mobile","less","got","blog","party","payment","equipment","login","student","let","programs","offers","legal","above","recent","park","stores","side","act","problem","red","give","memory","performance","social","q","august","quote","language","story","sell","options","experience","rates","create","key","body","young","america","important","field","few","east","paper","single","ii","age","activities","club","example","girls","additional","password","z","latest","something","road","gift","question","changes","night","ca","hard","texas","oct","pay","four","poker","status","browse","issue","range","building","seller","court","february","always","result","audio","light","write","war","nov","offer","blue","groups","al","easy","given","files","event","release","analysis","request","fax","china","making","picture","needs","possible","might","professional","yet","month","major","star","areas","future","space","committee","hand","sun","cards","problems","london","washington","meeting","rss","become","interest","id","child","keep","enter","california","porn","share","similar","garden","schools","million","added","reference","companies","listed","baby","learning","energy","run","delivery","net","popular","term","film","stories","put","computers","journal","reports","co","try","welcome","central","images","president","notice","god","original","head","radio","until","cell","color","self","council","away","includes","track","australia","discussion","archive","once","others","entertainment","agreement","format","least","society","months","log","safety","friends","sure","faq","trade","edition","cars","messages","marketing","tell","further","updated","association","able","having","provides","david","fun","already","green","studies","close","common","drive","specific","several","gold","feb","living","sep","collection","called","short","arts","lot","ask","display","limited","powered","solutions","means","director","daily","beach","past","natural","whether","due","et","electronics","five","upon","period","planning","database","says","official","weather","mar","land","average","done","technical","window","france","pro","region","island","record","direct","microsoft","conference","environment","records","st","district","calendar","costs","style","url","front","statement","update","parts","aug","ever","downloads","early","miles","sound","resource","present","applications","either","ago","document","word","works","material","bill","apr","written","talk","federal","hosting","rules","final","adult","tickets","thing","centre","requirements","via","cheap","nude","kids","finance","true","minutes","else","mark","third","rock","gifts","europe","reading","topics","bad","individual","tips","plus","auto","cover","usually","edit","together","videos","percent","fast","function","fact","unit","getting","global","tech","meet","far","economic","en","player","projects","lyrics","often","subscribe","submit","germany","amount","watch","included","feel","though","bank","risk","thanks","everything","deals","various","words","linux","jul","production","commercial","james","weight","town","heart","advertising","received","choose","treatment","newsletter","archives","points","knowledge","magazine","error","camera","jun","girl","currently","construction","toys","registered","clear","golf","receive","domain","methods","chapter","makes","protection","policies","loan","wide","beauty","manager","india","position","taken","sort","listings","models","michael","known","half","cases","step","engineering","florida","simple","quick","none","wireless","license","paul","friday","lake","whole","annual","published","later","basic","sony","shows","corporate","google","church","method","purchase","customers","active","response","practice","hardware","figure","materials","fire","holiday","chat","enough","designed","along","among","death","writing","speed","html","countries","loss","face","brand","discount","higher","effects","created","remember","standards","oil","bit","yellow","political","increase","advertise","kingdom","base","near","environmental","thought","stuff","french","storage","oh","japan","doing","loans","shoes","entry","stay","nature","orders","availability","africa","summary","turn","mean","growth","notes","agency","king","monday","european","activity","copy","although","drug","pics","western","income","force","cash","employment","overall","bay","river","commission","ad","package","contents","seen","players","engine","port","album","regional","stop","supplies","started","administration","bar","institute","views","plans","double","dog","build","screen","exchange","types","soon","sponsored","lines","electronic","continue","across","benefits","needed","season","apply","someone","held","ny","anything","printer","condition","effective","believe","organization","effect","asked","eur","mind","sunday","selection","casino","pdf","lost","tour","menu","volume","cross","anyone","mortgage","hope","silver","corporation","wish","inside","solution","mature","role","rather","weeks","addition","came","supply","nothing","certain","usr","executive","running","lower","necessary","union","jewelry","according","dc","clothing","mon","com","particular","fine","names","robert","homepage","hour","gas","skills","six","bush","islands","advice","career","military","rental","decision","leave","british","teens","pre","huge","sat","woman","facilities","zip","bid","kind","sellers","middle","move","cable","opportunities","taking","values","division","coming","tuesday","object","lesbian","appropriate","machine","logo","length","actually","nice","score","statistics","client","ok","returns","capital","follow","sample","investment","sent","shown","saturday","christmas","england","culture","band","flash","ms","lead","george","choice","went","starting","registration","fri","thursday","courses","consumer","hi","airport","foreign","artist","outside","furniture","levels","channel","letter","mode","phones","ideas","wednesday","structure","fund","summer","allow","degree","contract","button","releases","wed","homes","super","male","matter","custom","virginia","almost","took","located","multiple","asian","distribution","editor","inn","industrial","cause","potential","song","cnet","ltd","los","hp","focus","late","fall","featured","idea","rooms","female","responsible","inc","communications","win","associated","thomas","primary","cancer","numbers","reason","tool","browser","spring","foundation","answer","voice","eg","friendly","schedule","documents","communication","purpose","feature","bed","comes","police","everyone","independent","ip","approach","cameras","brown","physical","operating","hill","maps","medicine","deal","hold","ratings","chicago","forms","glass","happy","tue","smith","wanted","developed","thank","safe","unique","survey","prior","telephone","sport","ready","feed","animal","sources","mexico","population","pa","regular","secure","navigation","operations","therefore","ass","simply","evidence","station","christian","round","paypal","favorite","understand","option","master","valley","recently","probably","thu","rentals","sea","built","publications","blood","cut","worldwide","improve","connection","publisher","hall","larger","anti","networks","earth","parents","nokia","impact","transfer","introduction","kitchen","strong","tel","carolina","wedding","properties","hospital","ground","overview","ship","accommodation","owners","disease","tx","excellent","paid","italy","perfect","hair","opportunity","kit","classic","basis","command","cities","william","express","anal","award","distance","tree","peter","assessment","ensure","thus","wall","ie","involved","el","extra","especially","interface","pussy","partners","budget","rated","guides","success","maximum","ma","operation","existing","quite","selected","boy","amazon","patients","restaurants","beautiful","warning","wine","locations","horse","vote","forward","flowers","stars","significant","lists","technologies","owner","retail","animals","useful","directly","manufacturer","ways","est","son","providing","rule","mac","housing","takes","iii","gmt","bring","catalog","searches","max","trying","mother","authority","considered","told","xml","traffic","programme","joined","input","strategy","feet","agent","valid","bin","modern","senior","ireland","sexy","teaching","door","grand","testing","trial","charge","units","instead","canadian","cool","normal","wrote","enterprise","ships","entire","educational","md","leading","metal","positive","fl","fitness","chinese","opinion","mb","asia","football","abstract","uses","output","funds","mr","greater","likely","develop","employees","artists","alternative","processing","responsibility","resolution","java","guest","seems","publication","pass","relations","trust","van","contains","session","multi","photography","republic","fees","components","vacation","century","academic","assistance","completed","skin","graphics","indian","prev","ads","mary","il","expected","ring","grade","dating","pacific","mountain","organizations","pop","filter","mailing","vehicle","longer","consider","int","northern","behind","panel","floor","german","buying","match","proposed","default","require","iraq","boys","outdoor","deep","morning","otherwise","allows","rest","protein","plant","reported","hit","transportation","mm","pool","mini","politics","partner","disclaimer","authors","boards","faculty","parties","fish","membership","mission","eye","string","sense","modified","pack","released","stage","internal","goods","recommended","born","unless","richard","detailed","japanese","race","approved","background","target","except","character","usb","maintenance","ability","maybe","functions","ed","moving","brands","places","php","pretty","trademarks","phentermine","spain","southern","yourself","etc","winter","rape","battery","youth","pressure","submitted","boston","incest","debt","keywords","medium","television","interested","core","break","purposes","throughout","sets","dance","wood","msn","itself","defined","papers","playing","awards","fee","studio","reader","virtual","device","established","answers","rent","las","remote","dark","programming","external","apple","le","regarding","instructions","min","offered","theory","enjoy","remove","aid","surface","minimum","visual","host","variety","teachers","isbn","martin","manual","block","subjects","agents","increased","repair","fair","civil","steel","understanding","songs","fixed","wrong","beginning","hands","associates","finally","az","updates","desktop","classes","paris","ohio","gets","sector","capacity","requires","jersey","un","fat","fully","father","electric","saw","instruments","quotes","officer","driver","businesses","dead","respect","unknown","specified","restaurant","mike","trip","pst","worth","mi","procedures","poor","teacher","xxx","eyes","relationship","workers","farm","fucking","georgia","peace","traditional","campus","tom","showing","creative","coast","benefit","progress","funding","devices","lord","grant","sub","agree","fiction","hear","sometimes","watches","careers","beyond","goes","families","led","museum","themselves","fan","transport","interesting","blogs","wife","evaluation","accepted","former","implementation","ten","hits","zone","complex","th","cat","galleries","references","die","presented","jack","flat","flow","agencies","literature","respective","parent","spanish","michigan","columbia","setting","dr","scale","stand","economy","highest","helpful","monthly","critical","frame","musical","definition","secretary","angeles","networking","path","australian","employee","chief","gives","kb","bottom","magazines","packages","detail","francisco","laws","changed","pet","heard","begin","individuals","colorado","royal","clean","switch","russian","largest","african","guy","titles","relevant","guidelines","justice","connect","bible","dev","cup","basket","applied","weekly","vol","installation","described","demand","pp","suite","vegas","na","square","chris","attention","advance","skip","diet","army","auction","gear","lee","os","difference","allowed","correct","charles","nation","selling","lots","piece","sheet","firm","seven","older","illinois","regulations","elements","species","jump","cells","module","resort","facility","random","pricing","dvds","certificate","minister","motion","looks","fashion","directions","visitors","documentation","monitor","trading","forest","calls","whose","coverage","couple","giving","chance","vision","ball","ending","clients","actions","listen","discuss","accept","automotive","naked","goal","successful","sold","wind","communities","clinical","situation","sciences","markets","lowest","highly","publishing","appear","emergency","developing","lives","currency","leather","determine","milf","temperature","palm","announcements","patient","actual","historical","stone","bob","commerce","ringtones","perhaps","persons","difficult","scientific","satellite","fit","tests","village","accounts","amateur","ex","met","pain","xbox","particularly","factors","coffee","www","settings","cum","buyer","cultural","steve","easily","oral","ford","poster","edge","functional","root","au","fi","closed","holidays","ice","pink","zealand","balance","monitoring","graduate","replies","shot","nc","architecture","initial","label","thinking","scott","llc","sec","recommend","canon","hardcore","league","waste","minute","bus","provider","optional","dictionary","cold","accounting","manufacturing","sections","chair","fishing","effort","phase","fields","bag","fantasy","po","letters","motor","va","professor","context","install","shirt","apparel","generally","continued","foot","mass","crime","count","breast","techniques","ibm","rd","johnson","sc","quickly","dollars","websites","religion","claim","driving","permission","surgery","patch","heat","wild","measures","generation","kansas","miss","chemical","doctor","task","reduce","brought","himself","nor","component","enable","exercise","bug","santa","mid","guarantee","leader","diamond","israel","se","processes","soft","servers","alone","meetings","seconds","jones","arizona","keyword","interests","flight","congress","fuel","username","walk","fuck","produced","italian","paperback","classifieds","wait","supported","pocket","saint","rose","freedom","argument","competition","creating","jim","drugs","joint","premium","providers","fresh","characters","attorney","upgrade","di","factor","growing","thousands","km","stream","apartments","pick","hearing","eastern","auctions","therapy","entries","dates","generated","signed","upper","administrative","serious","prime","samsung","limit","began","louis","steps","errors","shops","bondage","del","efforts","informed","ga","ac","thoughts","creek","ft","worked","quantity","urban","practices","sorted","reporting","essential","myself","tours","platform","load","affiliate","labor","immediately","admin","nursing","defense","machines","designated","tags","heavy","covered","recovery","joe","guys","integrated","configuration","cock","merchant","comprehensive","expert","universal","protect","drop","solid","cds","presentation","languages","became","orange","compliance","vehicles","prevent","theme","rich","im","campaign","marine","improvement","vs","guitar","finding","pennsylvania","examples","ipod","saying","spirit","ar","claims","porno","challenge","motorola","acceptance","strategies","mo","seem","affairs","touch","intended","towards","sa","goals","hire","election","suggest","branch","charges","serve","affiliates","reasons","magic","mount","smart","talking","gave","ones","latin","multimedia","xp","tits","avoid","certified","manage","corner","rank","computing","oregon","element","birth","virus","abuse","interactive","requests","separate","quarter","procedure","leadership","tables","define","racing","religious","facts","breakfast","kong","column","plants","faith","chain","developer","identify","avenue","missing","died","approximately","domestic","sitemap","recommendations","moved","houston","reach","comparison","mental","viewed","moment","extended","sequence","inch","attack","sorry","centers","opening","damage","lab","reserve","recipes","cvs","gamma","plastic","produce","snow","placed","truth","counter","failure","follows","eu","weekend","dollar","camp","ontario","automatically","des","minnesota","films","bridge","native","fill","williams","movement","printing","baseball","owned","approval","draft","chart","played","contacts","cc","jesus","readers","clubs","lcd","wa","jackson","equal","adventure","matching","offering","shirts","profit","leaders","posters","institutions","assistant","variable","ave","dj","advertisement","expect","parking","headlines","yesterday","compared","determined","wholesale","workshop","russia","gone","codes","kinds","extension","seattle","statements","golden","completely","teams","fort","cm","wi","lighting","senate","forces","funny","brother","gene","turned","portable","tried","electrical","applicable","disc","returned","pattern","ct","hentai","boat","named","theatre","laser","earlier","manufacturers","sponsor","classical","icon","warranty","dedicated","indiana","direction","harry","basketball","objects","ends","delete","evening","assembly","nuclear","taxes","mouse","signal","criminal","issued","brain","sexual","wisconsin","powerful","dream","obtained","false","da","cast","flower","felt","personnel","passed","supplied","identified","falls","pic","soul","aids","opinions","promote","stated","stats","hawaii","professionals","appears","carry","flag","decided","nj","covers","hr","em","advantage","hello","designs","maintain","tourism","priority","newsletters","adults","clips","savings","iv","graphic","atom","payments","rw","estimated","binding","brief","ended","winning","eight","anonymous","iron","straight","script","served","wants","miscellaneous","prepared","void","dining","alert","integration","atlanta","dakota","tag","interview","mix","framework","disk","installed","queen","vhs","credits","clearly","fix","handle","sweet","desk","criteria","pubmed","dave","massachusetts","diego","hong","vice","associate","ne","truck","behavior","enlarge","ray","frequently","revenue","measure","changing","votes","du","duty","looked","discussions","bear","gain","festival","laboratory","ocean","flights","experts","signs","lack","depth","iowa","whatever","logged","laptop","vintage","train","exactly","dry","explore","maryland","spa","concept","nearly","eligible","checkout","reality","forgot","handling","origin","knew","gaming","feeds","billion","destination","scotland","faster","intelligence","dallas","bought","con","ups","nations","route","followed","specifications","broken","tripadvisor","frank","alaska","zoom","blow","battle","residential","anime","speak","decisions","industries","protocol","query","clip","partnership","editorial","nt","expression","es","equity","provisions","speech","wire","principles","suggestions","rural","shared","sounds","replacement","tape","strategic","judge","spam","economics","acid","bytes","cent","forced","compatible","fight","apartment","height","null","zero","speaker","filed","gb","netherlands","obtain","bc","consulting","recreation","offices","designer","remain","managed","pr","failed","marriage","roll","korea","banks","fr","participants","secret","bath","aa","kelly","leads","negative","austin","favorites","toronto","theater","springs","missouri","andrew","var","perform","healthy","translation","estimates","font","assets","injury","mt","joseph","ministry","drivers","lawyer","figures","married","protected","proposal","sharing","philadelphia","portal","waiting","birthday","beta","fail","gratis","banking","officials","brian","toward","won","slightly","assist","conduct","contained","lingerie","shemale","legislation","calling","parameters","jazz","serving","bags","profiles","miami","comics","matters","houses","doc","postal","relationships","tennessee","wear","controls","breaking","combined","ultimate","wales","representative","frequency","introduced","minor","finish","departments","residents","noted","displayed","mom","reduced","physics","rare","spent","performed","extreme","samples","davis","daniel","bars","reviewed","row","oz","forecast","removed","helps","singles","administrator","cycle","amounts","contain","accuracy","dual","rise","usd","sleep","mg","bird","pharmacy","brazil","creation","static","scene","hunter","addresses","lady","crystal","famous","writer","chairman","violence","fans","oklahoma","speakers","drink","academy","dynamic","gender","eat","permanent","agriculture","dell","cleaning","constitutes","portfolio","practical","delivered","collectibles","infrastructure","exclusive","seat","concerns","colour","vendor","originally","intel","utilities","philosophy","regulation","officers","reduction","aim","bids","referred","supports","nutrition","recording","regions","junior","toll","les","cape","ann","rings","meaning","tip","secondary","wonderful","mine","ladies","henry","ticket","announced","guess","agreed","prevention","whom","ski","soccer","math","import","posting","presence","instant","mentioned","automatic","healthcare","viewing","maintained","ch","increasing","majority","connected","christ","dan","dogs","sd","directors","aspects","austria","ahead","moon","participation","scheme","utility","preview","fly","manner","matrix","containing","combination","devel","amendment","despite","strength","guaranteed","turkey","libraries","proper","distributed","degrees","singapore","enterprises","delta","fear","seeking","inches","phoenix","rs","convention","shares","principal","daughter","standing","voyeur","comfort","colors","wars","cisco","ordering","kept","alpha","appeal","cruise","bonus","certification","previously","hey","bookmark","buildings","specials","beat","disney","household","batteries","adobe","smoking","bbc","becomes","drives","arms","alabama","tea","improved","trees","avg","achieve","positions","dress","subscription","dealer","contemporary","sky","utah","nearby","rom","carried","happen","exposure","panasonic","hide","permalink","signature","gambling","refer","miller","provision","outdoors","clothes","caused","luxury","babes","frames","viagra","certainly","indeed","newspaper","toy","circuit","layer","printed","slow","removal","easier","src","liability","trademark","hip","printers","faqs","nine","adding","kentucky","mostly","eric","spot","taylor","trackback","prints","spend","factory","interior","revised","grow","americans","optical","promotion","relative","amazing","clock","dot","hiv","identity","suites","conversion","feeling","hidden","reasonable","victoria","serial","relief","revision","broadband","influence","ratio","pda","importance","rain","onto","dsl","planet","webmaster","copies","recipe","zum","permit","seeing","proof","dna","diff","tennis","bass","prescription","bedroom","empty","instance","hole","pets","ride","licensed","orlando","specifically","tim","bureau","maine","sql","represent","conservation","pair","ideal","specs","recorded","don","pieces","finished","parks","dinner","lawyers","sydney","stress","cream","ss","runs","trends","yeah","discover","sexo","ap","patterns","boxes","louisiana","hills","javascript","fourth","nm","advisor","mn","marketplace","nd","evil","aware","wilson","shape","evolution","irish","certificates","objectives","stations","suggested","gps","op","remains","acc","greatest","firms","concerned","euro","operator","structures","generic","encyclopedia","usage","cap","ink","charts","continuing","mixed","census","interracial","peak","tn","competitive","exist","wheel","transit","dick","suppliers","salt","compact","poetry","lights","tracking","angel","bell","keeping","preparation","attempt","receiving","matches","accordance","width","noise","engines","forget","array","discussed","accurate","stephen","elizabeth","climate","reservations","pin","playstation","alcohol","greek","instruction","managing","annotation","sister","raw","differences","walking","explain","smaller","newest","establish","gnu","happened","expressed","jeff","extent","sharp","lesbians","ben","lane","paragraph","kill","mathematics","aol","compensation","ce","export","managers","aircraft","modules","sweden","conflict","conducted","versions","employer","occur","percentage","knows","mississippi","describe","concern","backup","requested","citizens","connecticut","heritage","personals","immediate","holding","trouble","spread","coach","kevin","agricultural","expand","supporting","audience","assigned","jordan","collections","ages","participate","plug","specialist","cook","affect","virgin","experienced","investigation","raised","hat","institution","directed","dealers","searching","sporting","helping","perl","affected","lib","bike","totally","plate","expenses","indicate","blonde","ab","proceedings","favourite","transmission","anderson","utc","characteristics","der","lose","organic","seek","experiences","albums","cheats","extremely","verzeichnis","contracts","guests","hosted","diseases","concerning","developers","equivalent","chemistry","tony","neighborhood","nevada","kits","thailand","variables","agenda","anyway","continues","tracks","advisory","cam","curriculum","logic","template","prince","circle","soil","grants","anywhere","psychology","responses","atlantic","wet","circumstances","edward","investor","identification","ram","leaving","wildlife","appliances","matt","elementary","cooking","speaking","sponsors","fox","unlimited","respond","sizes","plain","exit","entered","iran","arm","keys","launch","wave","checking","costa","belgium","printable","holy","acts","guidance","mesh","trail","enforcement","symbol","crafts","highway","buddy","hardcover","observed","dean","setup","poll","booking","glossary","fiscal","celebrity","styles","denver","unix","filled","bond","channels","ericsson","appendix","notify","blues","chocolate","pub","portion","scope","hampshire","supplier","cables","cotton","bluetooth","controlled","requirement","authorities","biology","dental","killed","border","ancient","debate","representatives","starts","pregnancy","causes","arkansas","biography","leisure","attractions","learned","transactions","notebook","explorer","historic","attached","opened","tm","husband","disabled","authorized","crazy","upcoming","britain","concert","retirement","scores","financing","efficiency","sp","comedy","adopted","efficient","weblog","linear","commitment","specialty","bears","jean","hop","carrier","edited","constant","visa","mouth","jewish","meter","linked","portland","interviews","concepts","nh","gun","reflect","pure","deliver","wonder","hell","lessons","fruit","begins","qualified","reform","lens","alerts","treated","discovery","draw","mysql","classified","relating","assume","confidence","alliance","fm","confirm","warm","neither","lewis","howard","offline","leaves","engineer","lifestyle","consistent","replace","clearance","connections","inventory","converter","suck","organisation","babe","checks","reached","becoming","blowjob","safari","objective","indicated","sugar","crew","legs","sam","stick","securities","allen","pdt","relation","enabled","genre","slide","montana","volunteer","tested","rear","democratic","enhance","switzerland","exact","bound","parameter","adapter","processor","node","formal","dimensions","contribute","lock","hockey","storm","micro","colleges","laptops","mile","showed","challenges","editors","mens","threads","bowl","supreme","brothers","recognition","presents","ref","tank","submission","dolls","estimate","encourage","navy","kid","regulatory","inspection","consumers","cancel","limits","territory","transaction","manchester","weapons","paint","delay","pilot","outlet","contributions","continuous","db","czech","resulting","cambridge","initiative","novel","pan","execution","disability","increases","ultra","winner","idaho","contractor","ph","episode","examination","potter","dish","plays","bulletin","ia","pt","indicates","modify","oxford","adam","truly","epinions","painting","committed","extensive","affordable","universe","candidate","databases","patent","slot","psp","outstanding","ha","eating","perspective","planned","watching","lodge","messenger","mirror","tournament","consideration","ds","discounts","sterling","sessions","kernel","boobs","stocks","buyers","journals","gray","catalogue","ea","jennifer","antonio","charged","broad","taiwan","und","chosen","demo","greece","lg","swiss","sarah","clark","labour","hate","terminal","publishers","nights","behalf","caribbean","liquid","rice","nebraska","loop","salary","reservation","foods","gourmet","guard","properly","orleans","saving","nfl","remaining","empire","resume","twenty","newly","raise","prepare","avatar","gary","depending","illegal","expansion","vary","hundreds","rome","arab","lincoln","helped","premier","tomorrow","purchased","milk","decide","consent","drama","visiting","performing","downtown","keyboard","contest","collected","nw","bands","boot","suitable","ff","absolutely","millions","lunch","dildo","audit","push","chamber","guinea","findings","muscle","featuring","iso","implement","clicking","scheduled","polls","typical","tower","yours","sum","misc","calculator","significantly","chicken","temporary","attend","shower","alan","sending","jason","tonight","dear","sufficient","holdem","shell","province","catholic","oak","vat","awareness","vancouver","governor","beer","seemed","contribution","measurement","swimming","spyware","formula","constitution","packaging","solar","jose","catch","jane","pakistan","ps","reliable","consultation","northwest","sir","doubt","earn","finder","unable","periods","classroom","tasks","democracy","attacks","kim","wallpaper","merchandise","const","resistance","doors","symptoms","resorts","biggest","memorial","visitor","twin","forth","insert","baltimore","gateway","ky","dont","alumni","drawing","candidates","charlotte","ordered","biological","fighting","transition","happens","preferences","spy","romance","instrument","bruce","split","themes","powers","heaven","br","bits","pregnant","twice","classification","focused","egypt","physician","hollywood","bargain","wikipedia","cellular","norway","vermont","asking","blocks","normally","lo","spiritual","hunting","diabetes","suit","ml","shift","chip","res","sit","bodies","photographs","cutting","wow","simon","writers","marks","flexible","loved","favourites","mapping","numerous","relatively","birds","satisfaction","represents","char","indexed","pittsburgh","superior","preferred","saved","paying","cartoon","shots","intellectual","moore","granted","choices","carbon","spending","comfortable","magnetic","interaction","listening","effectively","registry","crisis","outlook","massive","denmark","employed","bright","treat","header","cs","poverty","formed","piano","echo","que","grid","sheets","patrick","experimental","puerto","revolution","consolidation","displays","plasma","allowing","earnings","voip","mystery","landscape","dependent","mechanical","journey","delaware","bidding","consultants","risks","banner","applicant","charter","fig","barbara","cooperation","counties","acquisition","ports","implemented","sf","directories","recognized","dreams","blogger","notification","kg","licensing","stands","teach","occurred","textbooks","rapid","pull","hairy","diversity","cleveland","ut","reverse","deposit","seminar","investments","latina","nasa","wheels","sexcam","specify","accessibility","dutch","sensitive","templates","formats","tab","depends","boots","holds","router","concrete","si","editing","poland","folder","womens","css","completion","upload","pulse","universities","technique","contractors","milfhunter","voting","courts","notices","subscriptions","calculate","mc","detroit","alexander","broadcast","converted","metro","toshiba","anniversary","improvements","strip","specification","pearl","accident","nick","accessible","accessory","resident","plot","qty","possibly","airline","typically","representation","regard","pump","exists","arrangements","smooth","conferences","uniprotkb","beastiality","strike","consumption","birmingham","flashing","lp","narrow","afternoon","threat","surveys","sitting","putting","consultant","controller","ownership","committees","penis","legislative","researchers","vietnam","trailer","anne","castle","gardens","missed","malaysia","unsubscribe","antique","labels","willing","bio","molecular","upskirt","acting","heads","stored","exam","logos","residence","attorneys","milfs","antiques","density","hundred","ryan","operators","strange","sustainable","philippines","statistical","beds","breasts","mention","innovation","pcs","employers","grey","parallel","honda","amended","operate","bills","bold","bathroom","stable","opera","definitions","von","doctors","lesson","cinema","asset","ag","scan","elections","drinking","blowjobs","reaction","blank","enhanced","entitled","severe","generate","stainless","newspapers","hospitals","vi","deluxe","humor","aged","monitors","exception","lived","duration","bulk","successfully","indonesia","pursuant","sci","fabric","edt","visits","primarily","tight","domains","capabilities","pmid","contrast","recommendation","flying","recruitment","sin","berlin","cute","organized","ba","para","siemens","adoption","improving","cr","expensive","meant","capture","pounds","buffalo","organisations","plane","pg","explained","seed","programmes","desire","expertise","mechanism","camping","ee","jewellery","meets","welfare","peer","caught","eventually","marked","driven","measured","medline","bottle","agreements","considering","innovative","marshall","massage","rubber","conclusion","closing","tampa","thousand","meat","legend","grace","susan","ing","ks","adams","python","monster","alex","bang","villa","bone","columns","disorders","bugs","collaboration","hamilton","detection","ftp","cookies","inner","formation","tutorial","med","engineers","entity","cruises","gate","holder","proposals","moderator","sw","tutorials","settlement","portugal","lawrence","roman","duties","valuable","erotic","tone","collectables","ethics","forever","dragon","busy","captain","fantastic","imagine","brings","heating","leg","neck","hd","wing","governments","purchasing","scripts","abc","stereo","appointed","taste","dealing","commit","tiny","operational","rail","airlines","liberal","livecam","jay","trips","gap","sides","tube","turns","corresponding","descriptions","cache","belt","jacket","determination","animation","oracle","er","matthew","lease","productions","aviation","hobbies","proud","excess","disaster","console","commands","jr","telecommunications","instructor","giant","achieved","injuries","shipped","bestiality","seats","approaches","biz","alarm","voltage","anthony","nintendo","usual","loading","stamps","appeared","franklin","angle","rob","vinyl","highlights","mining","designers","melbourne","ongoing","worst","imaging","betting","scientists","liberty","wyoming","blackjack","argentina","era","convert","possibility","analyst","commissioner","dangerous","garage","exciting","reliability","thongs","gcc","unfortunately","respectively","volunteers","attachment","ringtone","finland","morgan","derived","pleasure","honor","asp","oriented","eagle","desktops","pants","columbus","nurse","prayer","appointment","workshops","hurricane","quiet","luck","postage","producer","represented","mortgages","dial","responsibilities","cheese","comic","carefully","jet","productivity","investors","crown","par","underground","diagnosis","maker","crack","principle","picks","vacations","gang","semester","calculated","cumshot","fetish","applies","casinos","appearance","smoke","apache","filters","incorporated","nv","craft","cake","notebooks","apart","fellow","blind","lounge","mad","algorithm","semi","coins","andy","gross","strongly","cafe","valentine","hilton","ken","proteins","horror","su","exp","familiar","capable","douglas","debian","till","involving","pen","investing","christopher","admission","epson","shoe","elected","carrying","victory","sand","madison","terrorism","joy","editions","cpu","mainly","ethnic","ran","parliament","actor","finds","seal","situations","fifth","allocated","citizen","vertical","corrections","structural","municipal","describes","prize","sr","occurs","jon","absolute","disabilities","consists","anytime","substance","prohibited","addressed","lies","pipe","soldiers","nr","guardian","lecture","simulation","layout","initiatives","ill","concentration","classics","lbs","lay","interpretation","horses","lol","dirty","deck","wayne","donate","taught","bankruptcy","mp","worker","optimization","alive","temple","substances","prove","discovered","wings","breaks","genetic","restrictions","participating","waters","promise","thin","exhibition","prefer","ridge","cabinet","modem","harris","mph","bringing","sick","dose","evaluate","tiffany","tropical","collect","bet","composition","toyota","streets","nationwide","vector","definitely","shaved","turning","buffer","purple","existence","commentary","larry","limousines","developments","def","immigration","destinations","lets","mutual","pipeline","necessarily","syntax","li","attribute","prison","skill","chairs","nl","everyday","apparently","surrounding","mountains","moves","popularity","inquiry","ethernet","checked","exhibit","throw","trend","sierra","visible","cats","desert","postposted","ya","oldest","rhode","nba","busty","coordinator","obviously","mercury","steven","handbook","greg","navigate","worse","summit","victims","epa","spaces","fundamental","burning","escape","coupons","somewhat","receiver","substantial","tr","progressive","cialis","bb","boats","glance","scottish","championship","arcade","richmond","sacramento","impossible","ron","russell","tells","obvious","fiber","depression","graph","covering","platinum","judgment","bedrooms","talks","filing","foster","modeling","passing","awarded","testimonials","trials","tissue","nz","memorabilia","clinton","masters","bonds","cartridge","alberta","explanation","folk","org","commons","cincinnati","subsection","fraud","electricity","permitted","spectrum","arrival","okay","pottery","emphasis","roger","aspect","workplace","awesome","mexican","confirmed","counts","priced","wallpapers","hist","crash","lift","desired","inter","closer","assumes","heights","shadow","riding","infection","firefox","lisa","expense","grove","eligibility","venture","clinic","korean","healing","princess","mall","entering","packet","spray","studios","involvement","dad","buttons","placement","observations","vbulletin","funded","thompson","winners","extend","roads","subsequent","pat","dublin","rolling","fell","motorcycle","yard","disclosure","establishment","memories","nelson","te","arrived","creates","faces","tourist","cocks","av","mayor","murder","sean","adequate","senator","yield","presentations","grades","cartoons","pour","digest","reg","lodging","tion","dust","hence","wiki","entirely","replaced","radar","rescue","undergraduate","losses","combat","reducing","stopped","occupation","lakes","butt","donations","associations","citysearch","closely","radiation","diary","seriously","kings","shooting","kent","adds","nsw","ear","flags","pci","baker","launched","elsewhere","pollution","conservative","guestbook","shock","effectiveness","walls","abroad","ebony","tie","ward","drawn","arthur","ian","visited","roof","walker","demonstrate","atmosphere","suggests","kiss","beast","ra","operated","experiment","targets","overseas","purchases","dodge","counsel","federation","pizza","invited","yards","assignment","chemicals","gordon","mod","farmers","rc","queries","bmw","rush","ukraine","absence","nearest","cluster","vendors","mpeg","whereas","yoga","serves","woods","surprise","lamp","rico","partial","shoppers","phil","everybody","couples","nashville","ranking","jokes","cst","http","ceo","simpson","twiki","sublime","counseling","palace","acceptable","satisfied","glad","wins","measurements","verify","globe","trusted","copper","milwaukee","rack","medication","warehouse","shareware","ec","rep","dicke","kerry","receipt","supposed","ordinary","nobody","ghost","violation","configure","stability","mit","applying","southwest","boss","pride","institutional","expectations","independence","knowing","reporter","metabolism","keith","champion","cloudy","linda","ross","personally","chile","anna","plenty","solo","sentence","throat","ignore","maria","uniform","excellence","wealth","tall","rm","somewhere","vacuum","dancing","attributes","recognize","brass","writes","plaza","pdas","outcomes","survival","quest","publish","sri","screening","toe","thumbnail","trans","jonathan","whenever","nova","lifetime","api","pioneer","booty","forgotten","acrobat","plates","acres","venue","athletic","thermal","essays","behaviour","vital","telling","fairly","coastal","config","cf","charity","intelligent","edinburgh","vt","excel","modes","obligation","campbell","wake","stupid","harbor","hungary","traveler","urw","segment","realize","regardless","lan","enemy","puzzle","rising","aluminum","wells","wishlist","opens","insight","sms","shit","restricted","republican","secrets","lucky","latter","merchants","thick","trailers","repeat","syndrome","philips","attendance","penalty","drum","glasses","enables","nec","iraqi","builder","vista","jessica","chips","terry","flood","foto","ease","arguments","amsterdam","orgy","arena","adventures","pupils","stewart","announcement","tabs","outcome","xx","appreciate","expanded","casual","grown","polish","lovely","extras","gm","centres","jerry","clause","smile","lands","ri","troops","indoor","bulgaria","armed","broker","charger","regularly","believed","pine","cooling","tend","gulf","rt","rick","trucks","cp","mechanisms","divorce","laura","shopper","tokyo","partly","nikon","customize","tradition","candy","pills","tiger","donald","folks","sensor","exposed","telecom","hunt","angels","deputy","indicators","sealed","thai","emissions","physicians","loaded","fred","complaint","scenes","experiments","balls","afghanistan","dd","boost","spanking","scholarship","governance","mill","founded","supplements","chronic","icons","tranny","moral","den","catering","aud","finger","keeps","pound","locate","camcorder","pl","trained","burn","implementing","roses","labs","ourselves","bread","tobacco","wooden","motors","tough","roberts","incident","gonna","dynamics","lie","crm","rf","conversation","decrease","cumshots","chest","pension","billy","revenues","emerging","worship","bukkake","capability","ak","fe","craig","herself","producing","churches","precision","damages","reserves","contributed","solve","shorts","reproduction","minority","td","diverse","amp","ingredients","sb","ah","johnny","sole","franchise","recorder","complaints","facing","sm","nancy","promotions","tones","passion","rehabilitation","maintaining","sight","laid","clay","defence","patches","weak","refund","usc","towns","environments","trembl","divided","blvd","reception","amd","wise","emails","cyprus","wv","odds","correctly","insider","seminars","consequences","makers","hearts","geography","appearing","integrity","worry","ns","discrimination","eve","carter","legacy","marc","pleased","danger","vitamin","widely","processed","phrase","genuine","raising","implications","functionality","paradise","hybrid","reads","roles","intermediate","emotional","sons","leaf","pad","glory","platforms","ja","bigger","billing","diesel","versus","combine","overnight","geographic","exceed","bs","rod","saudi","fault","cuba","hrs","preliminary","districts","introduce","silk","promotional","kate","chevrolet","babies","bi","karen","compiled","romantic","revealed","specialists","generator","albert","examine","jimmy","graham","suspension","bristol","margaret","compaq","sad","correction","wolf","slowly","authentication","communicate","rugby","supplement","showtimes","cal","portions","infant","promoting","sectors","samuel","fluid","grounds","fits","kick","regards","meal","ta","hurt","machinery","bandwidth","unlike","equation","baskets","probability","pot","dimension","wright","img","barry","proven","schedules","admissions","cached","warren","slip","studied","reviewer","involves","quarterly","rpm","profits","devil","grass","comply","marie","florist","illustrated","cherry","continental","alternate","deutsch","achievement","limitations","kenya","webcam","cuts","funeral","nutten","earrings","enjoyed","automated","chapters","pee","charlie","quebec","nipples","passenger","convenient","dennis","mars","francis","tvs","sized","manga","noticed","socket","silent","literary","egg","mhz","signals","caps","orientation","pill","theft","childhood","swing","symbols","lat","meta","humans","analog","facial","choosing","talent","dated","flexibility","seeker","wisdom","shoot","boundary","mint","packard","offset","payday","philip","elite","gi","spin","holders","believes","swedish","poems","deadline","jurisdiction","robot","displaying","witness","collins","equipped","stages","encouraged","sur","winds","powder","broadway","acquired","assess","wash","cartridges","stones","entrance","gnome","roots","declaration","losing","attempts","gadgets","noble","glasgow","automation","impacts","rev","gospel","advantages","shore","loves","induced","ll","knight","preparing","loose","aims","recipient","linking","extensions","appeals","cl","earned","illness","islamic","athletics","southeast","ieee","ho","alternatives","pending","parker","determining","lebanon","corp","personalized","kennedy","gt","sh","conditioning","teenage","soap","ae","triple","cooper","nyc","vincent","jam","secured","unusual","answered","partnerships","destruction","slots","increasingly","migration","disorder","routine","toolbar","basically","rocks","conventional","titans","applicants","wearing","axis","sought","genes","mounted","habitat","firewall","median","guns","scanner","herein","occupational","animated","horny","judicial","rio","hs","adjustment","hero","integer","treatments","bachelor","attitude","camcorders","engaged","falling","basics","montreal","carpet","rv","struct","lenses","binary","genetics","attended","difficulty","punk","collective","coalition","pi","dropped","enrollment","duke","walter","ai","pace","besides","wage","producers","ot","collector","arc","hosts","interfaces","advertisers","moments","atlas","strings","dawn","representing","observation","feels","torture","carl","deleted","coat","mitchell","mrs","rica","restoration","convenience","returning","ralph","opposition","container","yr","defendant","warner","confirmation","app","embedded","inkjet","supervisor","wizard","corps","actors","liver","peripherals","liable","brochure","morris","bestsellers","petition","eminem","recall","antenna","picked","assumed","departure","minneapolis","belief","killing","bikini","memphis","shoulder","decor","lookup","texts","harvard","brokers","roy","ion","diameter","ottawa","doll","ic","podcast","tit","seasons","peru","interactions","refine","bidder","singer","evans","herald","literacy","fails","aging","nike","intervention","pissing","fed","plugin","attraction","diving","invite","modification","alice","latinas","suppose","customized","reed","involve","moderate","terror","younger","thirty","mice","opposite","understood","rapidly","dealtime","ban","temp","intro","mercedes","zus","assurance","fisting","clerk","happening","vast","mills","outline","amendments","tramadol","holland","receives","jeans","metropolitan","compilation","verification","fonts","ent","odd","wrap","refers","mood","favor","veterans","quiz","mx","sigma","gr","attractive","xhtml","occasion","recordings","jefferson","victim","demands","sleeping","careful","ext","beam","gardening","obligations","arrive","orchestra","sunset","tracked","moreover","minimal","polyphonic","lottery","tops","framed","aside","outsourcing","licence","adjustable","allocation","michelle","essay","discipline","amy","ts","demonstrated","dialogue","identifying","alphabetical","camps","declared","dispatched","aaron","handheld","trace","disposal","shut","florists","packs","ge","installing","switches","romania","voluntary","ncaa","thou","consult","phd","greatly","blogging","mask","cycling","midnight","ng","commonly","pe","photographer","inform","turkish","coal","cry","messaging","pentium","quantum","murray","intent","tt","zoo","largely","pleasant","announce","constructed","additions","requiring","spoke","aka","arrow","engagement","sampling","rough","weird","tee","refinance","lion","inspired","holes","weddings","blade","suddenly","oxygen","cookie","meals","canyon","goto","meters","merely","calendars","arrangement","conclusions","passes","bibliography","pointer","compatibility","stretch","durham","furthermore","permits","cooperative","muslim","xl","neil","sleeve","netscape","cleaner","cricket","beef","feeding","stroke","township","rankings","measuring","cad","hats","robin","robinson","jacksonville","strap","headquarters","sharon","crowd","tcp","transfers","surf","olympic","transformation","remained","attachments","dv","dir","entities","customs","administrators","personality","rainbow","hook","roulette","decline","gloves","israeli","medicare","cord","skiing","cloud","facilitate","subscriber","valve","val","hewlett","explains","proceed","flickr","feelings","knife","jamaica","priorities","shelf","bookstore","timing","liked","parenting","adopt","denied","fotos","incredible","britney","freeware","fucked","donation","outer","crop","deaths","rivers","commonwealth","pharmaceutical","manhattan","tales","katrina","workforce","islam","nodes","tu","fy","thumbs","seeds","cited","lite","ghz","hub","targeted","organizational","skype","realized","twelve","founder","decade","gamecube","rr","dispute","portuguese","tired","titten","adverse","everywhere","excerpt","eng","steam","discharge","ef","drinks","ace","voices","acute","halloween","climbing","stood","sing","tons","perfume","carol","honest","albany","hazardous","restore","stack","methodology","somebody","sue","ep","housewares","reputation","resistant","democrats","recycling","hang","gbp","curve","creator","amber","qualifications","museums","coding","slideshow","tracker","variation","passage","transferred","trunk","hiking","lb","damn","pierre","jelsoft","headset","photograph","oakland","colombia","waves","camel","distributor","lamps","underlying","hood","wrestling","suicide","archived","photoshop","jp","chi","bt","arabia","gathering","projection","juice","chase","mathematical","logical","sauce","fame","extract","specialized","diagnostic","panama","indianapolis","af","payable","corporations","courtesy","criticism","automobile","confidential","rfc","statutory","accommodations","athens","northeast","downloaded","judges","sl","seo","retired","isp","remarks","detected","decades","paintings","walked","arising","nissan","bracelet","ins","eggs","juvenile","injection","yorkshire","populations","protective","afraid","acoustic","railway","cassette","initially","indicator","pointed","hb","jpg","causing","mistake","norton","locked","eliminate","tc","fusion","mineral","sunglasses","ruby","steering","beads","fortune","preference","canvas","threshold","parish","claimed","screens","cemetery","planner","croatia","flows","stadium","venezuela","exploration","mins","fewer","sequences","coupon","nurses","ssl","stem","proxy","gangbang","astronomy","lanka","opt","edwards","drew","contests","flu","translate","announces","mlb","costume","tagged","berkeley","voted","killer","bikes","gates","adjusted","rap","tune","bishop","pulled","corn","gp","shaped","compression","seasonal","establishing","farmer","counters","puts","constitutional","grew","perfectly","tin","slave","instantly","cultures","norfolk","coaching","examined","trek","encoding","litigation","submissions","oem","heroes","painted","lycos","ir","zdnet","broadcasting","horizontal","artwork","cosmetic","resulted","portrait","terrorist","informational","ethical","carriers","ecommerce","mobility","floral","builders","ties","struggle","schemes","suffering","neutral","fisher","rat","spears","prospective","dildos","bedding","ultimately","joining","heading","equally","artificial","bearing","spectacular","coordination","connector","brad","combo","seniors","worlds","guilty","affiliated","activation","naturally","haven","tablet","jury","dos","tail","subscribers","charm","lawn","violent","mitsubishi","underwear","basin","soup","potentially","ranch","constraints","crossing","inclusive","dimensional","cottage","drunk","considerable","crimes","resolved","mozilla","byte","toner","nose","latex","branches","anymore","oclc","delhi","holdings","alien","locator","selecting","processors","pantyhose","plc","broke","nepal","zimbabwe","difficulties","juan","complexity","msg","constantly","browsing","resolve","barcelona","presidential","documentary","cod","territories","melissa","moscow","thesis","thru","jews","nylon","palestinian","discs","rocky","bargains","frequent","trim","nigeria","ceiling","pixels","ensuring","hispanic","cv","cb","legislature","hospitality","gen","anybody","procurement","diamonds","espn","fleet","untitled","bunch","totals","marriott","singing","theoretical","afford","exercises","starring","referral","nhl","surveillance","optimal","quit","distinct","protocols","lung","highlight","substitute","inclusion","hopefully","brilliant","turner","sucking","cents","reuters","ti","fc","gel","todd","spoken","omega","evaluated","stayed","civic","assignments","fw","manuals","doug","sees","termination","watched","saver","thereof","grill","households","gs","redeem","rogers","grain","aaa","authentic","regime","wanna","wishes","bull","montgomery","architectural","louisville","depend","differ","macintosh","movements","ranging","monica","repairs","breath","amenities","virtually","cole","mart","candle","hanging","colored","authorization","tale","verified","lynn","formerly","projector","bp","situated","comparative","std","seeks","herbal","loving","strictly","routing","docs","stanley","psychological","surprised","retailer","vitamins","elegant","gains","renewal","vid","genealogy","opposed","deemed","scoring","expenditure","panties","brooklyn","liverpool","sisters","critics","connectivity","spots","oo","algorithms","hacker","madrid","similarly","margin","coin","bbw","solely","fake","salon","collaborative","norman","fda","excluding","turbo","headed","voters","cure","madonna","commander","arch","ni","murphy","thinks","thats","suggestion","hdtv","soldier","phillips","asin","aimed","justin","bomb","harm","interval","mirrors","spotlight","tricks","reset","brush","investigate","thy","expansys","panels","repeated","assault","connecting","spare","logistics","deer","kodak","tongue","bowling","tri","danish","pal","monkey","proportion","filename","skirt","florence","invest","honey","um","analyses","drawings","significance","scenario","ye","fs","lovers","atomic","approx","symposium","arabic","gauge","essentials","junction","protecting","nn","faced","mat","rachel","solving","transmitted","weekends","screenshots","produces","oven","ted","intensive","chains","kingston","sixth","engage","deviant","noon","switching","quoted","adapters","correspondence","farms","imports","supervision","cheat","bronze","expenditures","sandy","separation","testimony","suspect","celebrities","macro","sender","mandatory","boundaries","crucial","syndication","gym","celebration","kde","adjacent","filtering","tuition","spouse","exotic","viewer","signup","threats","luxembourg","puzzles","reaching","vb","damaged","cams","receptor","piss","laugh","joel","surgical","destroy","citation","pitch","autos","yo","premises","perry","proved","offensive","imperial","dozen","benjamin","deployment","teeth","cloth","studying","colleagues","stamp","lotus","salmon","olympus","separated","proc","cargo","tan","directive","fx","salem","mate","dl","starter","upgrades","likes","butter","pepper","weapon","luggage","burden","chef","tapes","zones","races","isle","stylish","slim","maple","luke","grocery","offshore","governing","retailers","depot","kenneth","comp","alt","pie","blend","harrison","ls","julie","occasionally","cbs","attending","emission","pete","spec","finest","realty","janet","bow","penn","recruiting","apparent","instructional","phpbb","autumn","traveling","probe","midi","permissions","biotechnology","toilet","ranked","jackets","routes","packed","excited","outreach","helen","mounting","recover","tied","lopez","balanced","prescribed","catherine","timely","talked","upskirts","debug","delayed","chuck","reproduced","hon","dale","explicit","calculation","villas","ebook","consolidated","boob","exclude","peeing","occasions","brooks","equations","newton","oils","sept","exceptional","anxiety","bingo","whilst","spatial","respondents","unto","lt","ceramic","prompt","precious","minds","annually","considerations","scanners","atm","xanax","eq","pays","cox","fingers","sunny","ebooks","delivers","je","queensland","necklace","musicians","leeds","composite","unavailable","cedar","arranged","lang","theaters","advocacy","raleigh","stud","fold","essentially","designing","threaded","uv","qualify","fingering","blair","hopes","assessments","cms","mason","diagram","burns","pumps","slut","ejaculation","footwear","sg","vic","beijing","peoples","victor","mario","pos","attach","licenses","utils","removing","advised","brunswick","spider","phys","ranges","pairs","sensitivity","trails","preservation","hudson","isolated","calgary","interim","assisted","divine","streaming","approve","chose","compound","intensity","technological","syndicate","abortion","dialog","venues","blast","wellness","calcium","newport","antivirus","addressing","pole","discounted","indians","shield","harvest","membrane","prague","previews","bangladesh","constitute","locally","concluded","pickup","desperate","mothers","nascar","iceland","demonstration","governmental","manufactured","candles","graduation","mega","bend","sailing","variations","moms","sacred","addiction","morocco","chrome","tommy","springfield","refused","brake","exterior","greeting","ecology","oliver","congo","glen","botswana","nav","delays","synthesis","olive","undefined","unemployment","cyber","verizon","scored","enhancement","newcastle","clone","dicks","velocity","lambda","relay","composed","tears","performances","oasis","baseline","cab","angry","fa","societies","silicon","brazilian","identical","petroleum","compete","ist","norwegian","lover","belong","honolulu","beatles","lips","escort","retention","exchanges","pond","rolls","thomson","barnes","soundtrack","wondering","malta","daddy","lc","ferry","rabbit","profession","seating","dam","cnn","separately","physiology","lil","collecting","das","exports","omaha","tire","participant","scholarships","recreational","dominican","chad","electron","loads","friendship","heather","passport","motel","unions","treasury","warrant","sys","solaris","frozen","occupied","josh","royalty","scales","rally","observer","sunshine","strain","drag","ceremony","somehow","arrested","expanding","provincial","investigations","icq","ripe","yamaha","rely","medications","hebrew","gained","rochester","dying","laundry","stuck","solomon","placing","stops","homework","adjust","assessed","advertiser","enabling","encryption","filling","downloadable","sophisticated","imposed","silence","scsi","focuses","soviet","possession","cu","laboratories","treaty","vocal","trainer","organ","stronger","volumes","advances","vegetables","lemon","toxic","dns","thumbnails","darkness","pty","ws","nuts","nail","bizrate","vienna","implied","span","stanford","sox","stockings","joke","respondent","packing","statute","rejected","satisfy","destroyed","shelter","chapel","gamespot","manufacture","layers","wordpress","guided","vulnerability","accountability","celebrate","accredited","appliance","compressed","bahamas","powell","mixture","zoophilia","bench","univ","tub","rider","scheduling","radius","perspectives","mortality","logging","hampton","christians","borders","therapeutic","pads","butts","inns","bobby","impressive","sheep","accordingly","architect","railroad","lectures","challenging","wines","nursery","harder","cups","ash","microwave","cheapest","accidents","travesti","relocation","stuart","contributors","salvador","ali","salad","np","monroe","tender","violations","foam","temperatures","paste","clouds","competitions","discretion","tft","tanzania","preserve","jvc","poem","vibrator","unsigned","staying","cosmetics","easter","theories","repository","praise","jeremy","venice","jo","concentrations","vibrators","estonia","christianity","veteran","streams","landing","signing","executed","katie","negotiations","realistic","dt","cgi","showcase","integral","asks","relax","namibia","generating","christina","congressional","synopsis","hardly","prairie","reunion","composer","bean","sword","absent","photographic","sells","ecuador","hoping","accessed","spirits","modifications","coral","pixel","float","colin","bias","imported","paths","bubble","por","acquire","contrary","millennium","tribune","vessel","acids","focusing","viruses","cheaper","admitted","dairy","admit","mem","fancy","equality","samoa","gc","achieving","tap","stickers","fisheries","exceptions","reactions","leasing","lauren","beliefs","ci","macromedia","companion","squad","analyze","ashley","scroll","relate","divisions","swim","wages","additionally","suffer","forests","fellowship","nano","invalid","concerts","martial","males","victorian","retain","colours","execute","tunnel","genres","cambodia","patents","copyrights","yn","chaos","lithuania","mastercard","wheat","chronicles","obtaining","beaver","updating","distribute","readings","decorative","kijiji","confused","compiler","enlargement","eagles","bases","vii","accused","bee","campaigns","unity","loud","conjunction","bride","rats","defines","airports","instances","indigenous","begun","cfr","brunette","packets","anchor","socks","validation","parade","corruption","stat","trigger","incentives","cholesterol","gathered","essex","slovenia","notified","differential","beaches","folders","dramatic","surfaces","terrible","routers","cruz","pendant","dresses","baptist","scientist","starsmerchant","hiring","clocks","arthritis","bios","females","wallace","nevertheless","reflects","taxation","fever","pmc","cuisine","surely","practitioners","transcript","myspace","theorem","inflation","thee","nb","ruth","pray","stylus","compounds","pope","drums","contracting","topless","arnold","structured","reasonably","jeep","chicks","bare","hung","cattle","mba","radical","graduates","rover","recommends","controlling","treasure","reload","distributors","flame","levitra","tanks","assuming","monetary","elderly","pit","arlington","mono","particles","floating","extraordinary","tile","indicating","bolivia","spell","hottest","stevens","coordinate","kuwait","exclusively","emily","alleged","limitation","widescreen","compile","squirting","webster","struck","rx","illustration","plymouth","warnings","construct","apps","inquiries","bridal","annex","mag","gsm","inspiration","tribal","curious","affecting","freight","rebate","meetup","eclipse","sudan","ddr","downloading","rec","shuttle","aggregate","stunning","cycles","affects","forecasts","detect","sluts","actively","ciao","ampland","knee","prep","pb","complicated","chem","fastest","butler","shopzilla","injured","decorating","payroll","cookbook","expressions","ton","courier","uploaded","shakespeare","hints","collapse","americas","connectors","twinks","unlikely","oe","gif","pros","conflicts","techno","beverage","tribute","wired","elvis","immune","latvia","travelers","forestry","barriers","cant","jd","rarely","gpl","infected","offerings","martha","genesis","barrier","argue","incorrect","trains","metals","bicycle","furnishings","letting","arise","guatemala","celtic","thereby","irc","jamie","particle","perception","minerals","advise","humidity","bottles","boxing","wy","dm","bangkok","renaissance","pathology","sara","bra","ordinance","hughes","photographers","bitch","infections","jeffrey","chess","operates","brisbane","configured","survive","oscar","festivals","menus","joan","possibilities","duck","reveal","canal","amino","phi","contributing","herbs","clinics","mls","cow","manitoba","analytical","missions","watson","lying","costumes","strict","dive","saddam","circulation","drill","offense","threesome","bryan","cet","protest","handjob","assumption","jerusalem","hobby","tries","transexuales","invention","nickname","fiji","technician","inline","executives","enquiries","washing","audi","staffing","cognitive","exploring","trick","enquiry","closure","raid","ppc","timber","volt","intense","div","playlist","registrar","showers","supporters","ruling","steady","dirt","statutes","withdrawal","myers","drops","predicted","wider","saskatchewan","jc","cancellation","plugins","enrolled","sensors","screw","ministers","publicly","hourly","blame","geneva","freebsd","veterinary","acer","prostores","reseller","dist","handed","suffered","intake","informal","relevance","incentive","butterfly","tucson","mechanics","heavily","swingers","fifty","headers","mistakes","numerical","ons","geek","uncle","defining","xnxx","counting","reflection","sink","accompanied","assure","invitation","devoted","princeton","jacob","sodium","randy","spirituality","hormone","meanwhile","proprietary","timothy","childrens","brick","grip","naval","thumbzilla","medieval","porcelain","avi","bridges","pichunter","captured","watt","thehun","decent","casting","dayton","translated","shortly","cameron","columnists","pins","carlos","reno","donna","andreas","warrior","diploma","cabin","innocent","bdsm","scanning","ide","consensus","polo","valium","copying","rpg","delivering","cordless","patricia","horn","eddie","uganda","fired","journalism","pd","prot","trivia","adidas","perth","frog","grammar","intention","syria","disagree","klein","harvey","tires","logs","undertaken","tgp","hazard","retro","leo","livesex","statewide","semiconductor","gregory","episodes","boolean","circular","anger","diy","mainland","illustrations","suits","chances","interact","snap","happiness","arg","substantially","bizarre","glenn","ur","auckland","olympics","fruits","identifier","geo","worldsex","ribbon","calculations","doe","jpeg","conducting","startup","suzuki","trinidad","ati","kissing","wal","handy","swap","exempt","crops","reduces","accomplished","calculators","geometry","impression","abs","slovakia","flip","guild","correlation","gorgeous","capitol","sim","dishes","rna","barbados","chrysler","nervous","refuse","extends","fragrance","mcdonald","replica","plumbing","brussels","tribe","neighbors","trades","superb","buzz","transparent","nuke","rid","trinity","charleston","handled","legends","boom","calm","champions","floors","selections","projectors","inappropriate","exhaust","comparing","shanghai","speaks","burton","vocational","davidson","copied","scotia","farming","gibson","pharmacies","fork","troy","ln","roller","introducing","batch","organize","appreciated","alter","nicole","latino","ghana","edges","uc","mixing","handles","skilled","fitted","albuquerque","harmony","distinguished","asthma","projected","assumptions","shareholders","twins","developmental","rip","zope","regulated","triangle","amend","anticipated","oriental","reward","windsor","zambia","completing","gmbh","buf","ld","hydrogen","webshots","sprint","comparable","chick","advocate","sims","confusion","copyrighted","tray","inputs","warranties","genome","escorts","documented","thong","medal","paperbacks","coaches","vessels","harbour","walks","sucks","sol","keyboards","sage","knives","eco","vulnerable","arrange","artistic","bat","honors","booth","indie","reflected","unified","bones","breed","detector","ignored","polar","fallen","precise","sussex","respiratory","notifications","msgid","transexual","mainstream","invoice","evaluating","lip","subcommittee","sap","gather","suse","maternity","backed","alfred","colonial","mf","carey","motels","forming","embassy","cave","journalists","danny","rebecca","slight","proceeds","indirect","amongst","wool","foundations","msgstr","arrest","volleyball","mw","adipex","horizon","nu","deeply","toolbox","ict","marina","liabilities","prizes","bosnia","browsers","decreased","patio","dp","tolerance","surfing","creativity","lloyd","describing","optics","pursue","lightning","overcome","eyed","ou","quotations","grab","inspector","attract","brighton","beans","bookmarks","ellis","disable","snake","succeed","leonard","lending","oops","reminder","nipple","xi","searched","behavioral","riverside","bathrooms","plains","sku","ht","raymond","insights","abilities","initiated","sullivan","za","midwest","karaoke","trap","lonely","fool","ve","nonprofit","lancaster","suspended","hereby","observe","julia","containers","attitudes","karl","berry","collar","simultaneously","racial","integrate","bermuda","amanda","sociology","mobiles","screenshot","exhibitions","kelkoo","confident","retrieved","exhibits","officially","consortium","dies","terrace","bacteria","pts","replied","seafood","novels","rh","rrp","recipients","playboy","ought","delicious","traditions","fg","jail","safely","finite","kidney","periodically","fixes","sends","durable","mazda","allied","throws","moisture","hungarian","roster","referring","symantec","spencer","wichita","nasdaq","uruguay","ooo","hz","transform","timer","tablets","tuning","gotten","educators","tyler","futures","vegetable","verse","highs","humanities","independently","wanting","custody","scratch","launches","ipaq","alignment","masturbating","henderson","bk","britannica","comm","ellen","competitors","nhs","rocket","aye","bullet","towers","racks","lace","nasty","visibility","latitude","consciousness","ste","tumor","ugly","deposits","beverly","mistress","encounter","trustees","watts","duncan","reprints","hart","bernard","resolutions","ment","accessing","forty","tubes","attempted","col","midlands","priest","floyd","ronald","analysts","queue","dx","sk","trance","locale","nicholas","biol","yu","bundle","hammer","invasion","witnesses","runner","rows","administered","notion","sq","skins","mailed","oc","fujitsu","spelling","arctic","exams","rewards","beneath","strengthen","defend","aj","frederick","medicaid","treo","infrared","seventh","gods","une","welsh","belly","aggressive","tex","advertisements","quarters","stolen","cia","sublimedirectory","soonest","haiti","disturbed","determines","sculpture","poly","ears","dod","wp","fist","naturals","neo","motivation","lenders","pharmacology","fitting","fixtures","bloggers","mere","agrees","passengers","quantities","petersburg","consistently","powerpoint","cons","surplus","elder","sonic","obituaries","cheers","dig","taxi","punishment","appreciation","subsequently","om","belarus","nat","zoning","gravity","providence","thumb","restriction","incorporate","backgrounds","treasurer","guitars","essence","flooring","lightweight","ethiopia","tp","mighty","athletes","humanity","transcription","jm","holmes","complications","scholars","dpi","scripting","gis","remembered","galaxy","chester","snapshot","caring","loc","worn","synthetic","shaw","vp","segments","testament","expo","dominant","twist","specifics","itunes","stomach","partially","buried","cn","newbie","minimize","darwin","ranks","wilderness","debut","generations","tournaments","bradley","deny","anatomy","bali","judy","sponsorship","headphones","fraction","trio","proceeding","cube","defects","volkswagen","uncertainty","breakdown","milton","marker","reconstruction","subsidiary","strengths","clarity","rugs","sandra","adelaide","encouraging","furnished","monaco","settled","folding","emirates","terrorists","airfare","comparisons","beneficial","distributions","vaccine","belize","crap","fate","viewpicture","promised","volvo","penny","robust","bookings","threatened","minolta","republicans","discusses","gui","porter","gras","jungle","ver","rn","responded","rim","abstracts","zen","ivory","alpine","dis","prediction","pharmaceuticals","andale","fabulous","remix","alias","thesaurus","individually","battlefield","literally","newer","kay","ecological","spice","oval","implies","cg","soma","ser","cooler","appraisal","consisting","maritime","periodic","submitting","overhead","ascii","prospect","shipment","breeding","citations","geographical","donor","mozambique","tension","href","benz","trash","shapes","wifi","tier","fwd","earl","manor","envelope","diane","homeland","disclaimers","championships","excluded","andrea","breeds","rapids","disco","sheffield","bailey","aus","endif","finishing","emotions","wellington","incoming","prospects","lexmark","cleaners","bulgarian","hwy","eternal","cashiers","guam","cite","aboriginal","remarkable","rotation","nam","preventing","productive","boulevard","eugene","ix","gdp","pig","metric","compliant","minus","penalties","bennett","imagination","hotmail","refurbished","joshua","armenia","varied","grande","closest","activated","actress","mess","conferencing","assign","armstrong","politicians","trackbacks","lit","accommodate","tigers","aurora","una","slides","milan","premiere","lender","villages","shade","chorus","christine","rhythm","digit","argued","dietary","symphony","clarke","sudden","accepting","precipitation","marilyn","lions","findlaw","ada","pools","tb","lyric","claire","isolation","speeds","sustained","matched","approximate","rope","carroll","rational","programmer","fighters","chambers","dump","greetings","inherited","warming","incomplete","vocals","chronicle","fountain","chubby","grave","legitimate","biographies","burner","yrs","foo","investigator","gba","plaintiff","finnish","gentle","bm","prisoners","deeper","muslims","hose","mediterranean","nightlife","footage","howto","worthy","reveals","architects","saints","entrepreneur","carries","sig","freelance","duo","excessive","devon","screensaver","helena","saves","regarded","valuation","unexpected","cigarette","fog","characteristic","marion","lobby","egyptian","tunisia","metallica","outlined","consequently","headline","treating","punch","appointments","str","gotta","cowboy","narrative","bahrain","enormous","karma","consist","betty","queens","academics","pubs","quantitative","shemales","lucas","screensavers","subdivision","tribes","vip","defeat","clicks","distinction","honduras","naughty","hazards","insured","harper","livestock","mardi","exemption","tenant","sustainability","cabinets","tattoo","shake","algebra","shadows","holly","formatting","silly","nutritional","yea","mercy","hartford","freely","marcus","sunrise","wrapping","mild","fur","nicaragua","weblogs","timeline","tar","belongs","rj","readily","affiliation","soc","fence","nudist","infinite","diana","ensures","relatives","lindsay","clan","legally","shame","satisfactory","revolutionary","bracelets","sync","civilian","telephony","mesa","fatal","remedy","realtors","breathing","briefly","thickness","adjustments","graphical","genius","discussing","aerospace","fighter","meaningful","flesh","retreat","adapted","barely","wherever","estates","rug","democrat","borough","maintains","failing","shortcuts","ka","retained","voyeurweb","pamela","andrews","marble","extending","jesse","specifies","hull","logitech","surrey","briefing","belkin","dem","accreditation","wav","blackberry","highland","meditation","modular","microphone","macedonia","combining","brandon","instrumental","giants","organizing","shed","balloon","moderators","winston","memo","ham","solved","tide","kazakhstan","hawaiian","standings","partition","invisible","gratuit","consoles","funk","fbi","qatar","magnet","translations","porsche","cayman","jaguar","reel","sheer","commodity","posing","wang","kilometers","rp","bind","thanksgiving","rand","hopkins","urgent","guarantees","infants","gothic","cylinder","witch","buck","indication","eh","congratulations","tba","cohen","sie","usgs","puppy","kathy","acre","graphs","surround","cigarettes","revenge","expires","enemies","lows","controllers","aqua","chen","emma","consultancy","finances","accepts","enjoying","conventions","eva","patrol","smell","pest","hc","italiano","coordinates","rca","fp","carnival","roughly","sticker","promises","responding","reef","physically","divide","stakeholders","hydrocodone","gst","consecutive","cornell","satin","bon","deserve","attempting","mailto","promo","jj","representations","chan","worried","tunes","garbage","competing","combines","mas","beth","bradford","len","phrases","kai","peninsula","chelsea","boring","reynolds","dom","jill","accurately","speeches","reaches","schema","considers","sofa","catalogs","ministries","vacancies","quizzes","parliamentary","obj","prefix","lucia","savannah","barrel","typing","nerve","dans","planets","deficit","boulder","pointing","renew","coupled","viii","myanmar","metadata","harold","circuits","floppy","texture","handbags","jar","ev","somerset","incurred","acknowledge","thoroughly","antigua","nottingham","thunder","tent","caution","identifies","questionnaire","qualification","locks","modelling","namely","miniature","dept","hack","dare","euros","interstate","pirates","aerial","hawk","consequence","rebel","systematic","perceived","origins","hired","makeup","textile","lamb","madagascar","nathan","tobago","presenting","cos","troubleshooting","uzbekistan","indexes","pac","rl","erp","centuries","gl","magnitude","ui","richardson","hindu","dh","fragrances","vocabulary","licking","earthquake","vpn","fundraising","fcc","markers","weights","albania","geological","assessing","lasting","wicked","eds","introduces","kills","roommate","webcams","pushed","webmasters","ro","df","computational","acdbentity","participated","junk","handhelds","wax","lucy","answering","hans","impressed","slope","reggae","failures","poet","conspiracy","surname","theology","nails","evident","whats","rides","rehab","epic","saturn","organizer","nut","allergy","sake","twisted","combinations","preceding","merit","enzyme","cumulative","zshops","planes","edmonton","tackle","disks","condo","pokemon","amplifier","ambien","arbitrary","prominent","retrieve","lexington","vernon","sans","worldcat","titanium","irs","fairy","builds","contacted","shaft","lean","bye","cdt","recorders","occasional","leslie","casio","deutsche","ana","postings","innovations","kitty","postcards","dude","drain","monte","fires","algeria","blessed","luis","reviewing","cardiff","cornwall","favors","potato","panic","explicitly","sticks","leone","transsexual","ez","citizenship","excuse","reforms","basement","onion","strand","pf","sandwich","uw","lawsuit","alto","informative","girlfriend","bloomberg","cheque","hierarchy","influenced","banners","reject","eau","abandoned","bd","circles","italic","beats","merry","mil","scuba","gore","complement","cult","dash","passive","mauritius","valued","cage","checklist","bangbus","requesting","courage","verde","lauderdale","scenarios","gazette","hitachi","divx","extraction","batman","elevation","hearings","coleman","hugh","lap","utilization","beverages","calibration","jake","eval","efficiently","anaheim","ping","textbook","dried","entertaining","prerequisite","luther","frontier","settle","stopping","refugees","knights","hypothesis","palmer","medicines","flux","derby","sao","peaceful","altered","pontiac","regression","doctrine","scenic","trainers","muze","enhancements","renewable","intersection","passwords","sewing","consistency","collectors","conclude","recognised","munich","oman","celebs","gmc","propose","hh","azerbaijan","lighter","rage","adsl","uh","prix","astrology","advisors","pavilion","tactics","trusts","occurring","supplemental","travelling","talented","annie","pillow","induction","derek","precisely","shorter","harley","spreading","provinces","relying","finals","paraguay","steal","parcel","refined","fd","bo","fifteen","widespread","incidence","fears","predict","boutique","acrylic","rolled","tuner","avon","incidents","peterson","rays","asn","shannon","toddler","enhancing","flavor","alike","walt","homeless","horrible","hungry","metallic","acne","blocked","interference","warriors","palestine","listprice","libs","undo","cadillac","atmospheric","malawi","wm","pk","sagem","knowledgestorm","dana","halo","ppm","curtis","parental","referenced","strikes","lesser","publicity","marathon","ant","proposition","gays","pressing","gasoline","apt","dressed","scout","belfast","exec","dealt","niagara","inf","eos","warcraft","charms","catalyst","trader","bucks","allowance","vcr","denial","uri","designation","thrown","prepaid","raises","gem","duplicate","electro","criterion","badge","wrist","civilization","analyzed","vietnamese","heath","tremendous","ballot","lexus","varying","remedies","validity","trustee","maui","handjobs","weighted","angola","squirt","performs","plastics","realm","corrected","jenny","helmet","salaries","postcard","elephant","yemen","encountered","tsunami","scholar","nickel","internationally","surrounded","psi","buses","expedia","geology","pct","wb","creatures","coating","commented","wallet","cleared","smilies","vids","accomplish","boating","drainage","shakira","corners","broader","vegetarian","rouge","yeast","yale","newfoundland","sn","qld","pas","clearing","investigated","dk","ambassador","coated","intend","stephanie","contacting","vegetation","doom","findarticles","louise","kenny","specially","owen","routines","hitting","yukon","beings","bite","issn","aquatic","reliance","habits","striking","myth","infectious","podcasts","singh","gig","gilbert","sas","ferrari","continuity","brook","fu","outputs","phenomenon","ensemble","insulin","assured","biblical","weed","conscious","accent","mysimon","eleven","wives","ambient","utilize","mileage","oecd","prostate","adaptor","auburn","unlock","hyundai","pledge","vampire","angela","relates","nitrogen","xerox","dice","merger","softball","referrals","quad","dock","differently","firewire","mods","nextel","framing","organised","musician","blocking","rwanda","sorts","integrating","vsnet","limiting","dispatch","revisions","papua","restored","hint","armor","riders","chargers","remark","dozens","varies","msie","reasoning","wn","liz","rendered","picking","charitable","guards","annotated","ccd","sv","convinced","openings","buys","burlington","replacing","researcher","watershed","councils","occupations","acknowledged","nudity","kruger","pockets","granny","pork","zu","equilibrium","viral","inquire","pipes","characterized","laden","aruba","cottages","realtor","merge","privilege","edgar","develops","qualifying","chassis","dubai","estimation","barn","pushing","llp","fleece","pediatric","boc","fare","dg","asus","pierce","allan","dressing","techrepublic","sperm","vg","bald","filme","craps","fuji","frost","leon","institutes","mold","dame","fo","sally","yacht","tracy","prefers","drilling","brochures","herb","tmp","alot","ate","breach","whale","traveller","appropriations","suspected","tomatoes","benchmark","beginners","instructors","highlighted","bedford","stationery","idle","mustang","unauthorized","clusters","antibody","competent","momentum","fin","wiring","io","pastor","mud","calvin","uni","shark","contributor","demonstrates","phases","grateful","emerald","gradually","laughing","grows","cliff","desirable","tract","ul","ballet","ol","journalist","abraham","js","bumper","afterwards","webpage","religions","garlic","hostels","shine","senegal","explosion","pn","banned","wendy","briefs","signatures","diffs","cove","mumbai","ozone","disciplines","casa","mu","daughters","conversations","radios","tariff","nvidia","opponent","pasta","simplified","muscles","serum","wrapped","swift","motherboard","runtime","inbox","focal","bibliographic","vagina","eden","distant","incl","champagne","ala","decimal","hq","deviation","superintendent","propecia","dip","nbc","samba","hostel","housewives","employ","mongolia","penguin","magical","influences","inspections","irrigation","miracle","manually","reprint","reid","wt","hydraulic","centered","robertson","flex","yearly","penetration","wound","belle","rosa","conviction","hash","omissions","writings","hamburg","lazy","mv","mpg","retrieval","qualities","cindy","lolita","fathers","carb","charging","cas","marvel","lined","cio","dow","prototype","importantly","rb","petite","apparatus","upc","terrain","dui","pens","explaining","yen","strips","gossip","rangers","nomination","empirical","mh","rotary","worm","dependence","discrete","beginner","boxed","lid","sexuality","polyester","cubic","deaf","commitments","suggesting","sapphire","kinase","skirts","mats","remainder","crawford","labeled","privileges","televisions","specializing","marking","commodities","pvc","serbia","sheriff","griffin","declined","guyana","spies","blah","mime","neighbor","motorcycles","elect","highways","thinkpad","concentrate","intimate","reproductive","preston","deadly","cunt","feof","bunny","chevy","molecules","rounds","longest","refrigerator","tions","intervals","sentences","dentists","usda","exclusion","workstation","holocaust","keen","flyer","peas","dosage","receivers","urls","customise","disposition","variance","navigator","investigators","cameroon","baking","marijuana","adaptive","computed","needle","baths","enb","gg","cathedral","brakes","og","nirvana","ko","fairfield","owns","til","invision","sticky","destiny","generous","madness","emacs","climb","blowing","fascinating","landscapes","heated","lafayette","jackie","wto","computation","hay","cardiovascular","ww","sparc","cardiac","salvation","dover","adrian","predictions","accompanying","vatican","brutal","learners","gd","selective","arbitration","configuring","token","editorials","zinc","sacrifice","seekers","guru","isa","removable","convergence","yields","gibraltar","levy","suited","numeric","anthropology","skating","kinda","aberdeen","emperor","grad","malpractice","dylan","bras","belts","blacks","educated","rebates","reporters","burke","proudly","pix","necessity","rendering","mic","inserted","pulling","basename","kyle","obesity","curves","suburban","touring","clara","vertex","bw","hepatitis","nationally","tomato","andorra","waterproof","expired","mj","travels","flush","waiver","pale","specialties","hayes","humanitarian","invitations","functioning","delight","survivor","garcia","cingular","economies","alexandria","bacterial","moses","counted","undertake","declare","continuously","johns","valves","gaps","impaired","achievements","donors","tear","jewel","teddy","lf","convertible","ata","teaches","ventures","nil","bufing","stranger","tragedy","julian","nest","pam","dryer","painful","velvet","tribunal","ruled","nato","pensions","prayers","funky","secretariat","nowhere","cop","paragraphs","gale","joins","adolescent","nominations","wesley","dim","lately","cancelled","scary","mattress","mpegs","brunei","likewise","banana","introductory","slovak","cakes","stan","reservoir","occurrence","idol","bloody","mixer","remind","wc","worcester","sbjct","demographic","charming","mai","tooth","disciplinary","annoying","respected","stays","disclose","affair","drove","washer","upset","restrict","springer","beside","mines","portraits","rebound","logan","mentor","interpreted","evaluations","fought","baghdad","elimination","metres","hypothetical","immigrants","complimentary","helicopter","pencil","freeze","hk","performer","abu","titled","commissions","sphere","powerseller","moss","ratios","concord","graduated","endorsed","ty","surprising","walnut","lance","ladder","italia","unnecessary","dramatically","liberia","sherman","cork","maximize","cj","hansen","senators","workout","mali","yugoslavia","bleeding","characterization","colon","likelihood","lanes","purse","fundamentals","contamination","mtv","endangered","compromise","masturbation","optimize","stating","dome","caroline","leu","expiration","namespace","align","peripheral","bless","engaging","negotiation","crest","opponents","triumph","nominated","confidentiality","electoral","changelog","welding","orgasm","deferred","alternatively","heel","alloy","condos","plots","polished","yang","gently","greensboro","tulsa","locking","casey","controversial","draws","fridge","blanket","bloom","qc","simpsons","lou","elliott","recovered","fraser","justify","upgrading","blades","pgp","loops","surge","frontpage","trauma","aw","tahoe","advert","possess","demanding","defensive","sip","flashers","subaru","forbidden","tf","vanilla","programmers","pj","monitored","installations","deutschland","picnic","souls","arrivals","spank","cw","practitioner","motivated","wr","dumb","smithsonian","hollow","vault","securely","examining","fioricet","groove","revelation","rg","pursuit","delegation","wires","bl","dictionaries","mails","backing","greenhouse","sleeps","vc","blake","transparency","dee","travis","wx","endless","figured","orbit","currencies","niger","bacon","survivors","positioning","heater","colony","cannon","circus","promoted","forbes","mae","moldova","mel","descending","paxil","spine","trout","enclosed","feat","temporarily","ntsc","cooked","thriller","transmit","apnic","fatty","gerald","pressed","frequencies","scanned","reflections","hunger","mariah","sic","municipality","usps","joyce","detective","surgeon","cement","experiencing","fireplace","endorsement","bg","planners","disputes","textiles","missile","intranet","closes","seq","psychiatry","persistent","deborah","conf","marco","assists","summaries","glow","gabriel","auditor","wma","aquarium","violin","prophet","cir","bracket","looksmart","isaac","oxide","oaks","magnificent","erik","colleague","naples","promptly","modems","adaptation","hu","harmful","paintball","prozac","sexually","enclosure","acm","dividend","newark","kw","paso","glucose","phantom","norm","playback","supervisors","westminster","turtle","ips","distances","absorption","treasures","dsc","warned","neural","ware","fossil","mia","hometown","badly","transcripts","apollo","wan","disappointed","persian","continually","communist","collectible","handmade","greene","entrepreneurs","robots","grenada","creations","jade","scoop","acquisitions","foul","keno","gtk","earning","mailman","sanyo","nested","biodiversity","excitement","somalia","movers","verbal","blink","presently","seas","carlo","workflow","mysterious","novelty","bryant","tiles","voyuer","librarian","subsidiaries","switched","stockholm","tamil","garmin","ru","pose","fuzzy","indonesian","grams","therapist","richards","mrna","budgets","toolkit","promising","relaxation","goat","render","carmen","ira","sen","thereafter","hardwood","erotica","temporal","sail","forge","commissioners","dense","dts","brave","forwarding","qt","awful","nightmare","airplane","reductions","southampton","istanbul","impose","organisms","sega","telescope","viewers","asbestos","portsmouth","cdna","meyer","enters","pod","savage","advancement","wu","harassment","willow","resumes","bolt","gage","throwing","existed","whore","generators","lu","wagon","barbie","dat","favour","soa","knock","urge","smtp","generates","potatoes","thorough","replication","inexpensive","kurt","receptors","peers","roland","optimum","neon","interventions","quilt","huntington","creature","ours","mounts","syracuse","internship","lone","refresh","aluminium","snowboard","beastality","webcast","michel","evanescence","subtle","coordinated","notre","shipments","maldives","stripes","firmware","antarctica","cope","shepherd","lm","canberra","cradle","chancellor","mambo","lime","kirk","flour","controversy","legendary","bool","sympathy","choir","avoiding","beautifully","blond","expects","cho","jumping","fabrics","antibodies","polymer","hygiene","wit","poultry","virtue","burst","examinations","surgeons","bouquet","immunology","promotes","mandate","wiley","departmental","bbs","spas","ind","corpus","johnston","terminology","gentleman","fibre","reproduce","convicted","shades","jets","indices","roommates","adware","qui","intl","threatening","spokesman","zoloft","activists","frankfurt","prisoner","daisy","halifax","encourages","ultram","cursor","assembled","earliest","donated","stuffed","restructuring","insects","terminals","crude","morrison","maiden","simulations","cz","sufficiently","examines","viking","myrtle","bored","cleanup","yarn","knit","conditional","mug","crossword","bother","budapest","conceptual","knitting","attacked","hl","bhutan","liechtenstein","mating","compute","redhead","arrives","translator","automobiles","tractor","allah","continent","ob","unwrap","fares","longitude","resist","challenged","telecharger","hoped","pike","safer","insertion","instrumentation","ids","hugo","wagner","constraint","groundwater","touched","strengthening","cologne","gzip","wishing","ranger","smallest","insulation","newman","marsh","ricky","ctrl","scared","theta","infringement","bent","laos","subjective","monsters","asylum","lightbox","robbie","stake","cocktail","outlets","swaziland","varieties","arbor","mediawiki","configurations","poison","ethnicity","dominated","costly","derivatives","prevents","stitch","lesotho","rifle","severity","rfid","notable","warfare","retailing","judiciary","embroidery","mama","inland","oscommerce","nonfiction","homeowners","racism","greenland","interpret","accord","vaio","modest","gamers","slr","licensee","countryside","sorting","liaison","bisexual","rel","unused","bulbs","ign","consuming","installer","tourists","sandals","powershot","bestselling","insure","packaged","behaviors","clarify","seconded","activate","waist","attributed","tg","seychelles","pv","fatigue","owl","patriot","sewer","crystals","kathleen","bosch","forthcoming","sandisk","num","treats","marino","detention","carson","vitro","exceeds","complementary","cosponsors","gallon","coil","battles","hyatt","traders","carlton","bitter","memorandum","burned","cardinal","dragons","converting","romeo","din","burundi","incredibly","delegates","turks","roma","demos","balancing","btw","att","vet","sided","claiming","psychiatric","tittens","teenagers","courtyard","presidents","offenders","depart","grading","cuban","tenants","expressly","distinctive","lily","brackets","unofficial","oversight","valentines","vonage","privately","wetlands","minded","resin","allies","twilight","preserved","crossed","kensington","monterey","linen","rita","quicktime","ascending","seals","nominal","alicia","decay","weaknesses","underwater","quartz","registers","eighth","pbs","usher","herbert","authorised","improves","advocates","phenomena","buffet","deciding","skate","vanuatu","joey","erotik","hackers","tilt","supportive","vw","granite","repeatedly","lynch","masses","transformed","athlete","targeting","franc","bead","enforce","preschool","similarity","landlord","leak","timor","dw","assorted","hm","implements","jl","adviser","hg","flats","compelling","vouchers","megapixel","booklet","expecting","cancun","heels","voter","reimbursement","turnover","urine","cheryl","radeon","capri","towel","ginger","italicized","suburbs","imagery","chromosome","optimized","sears","als","ffl","flies","upgraded","competence","colorful","inadequate","crying","matthews","amateurs","crane","defendants","deployed","governed","considerably","investigating","rotten","popup","mk","garnet","habit","bulb","scattered","honour","useless","protects","northwestern","audiences","iris","coupe","hal","benin","ppp","bach","manages","erosion","oceania","abundance","carpenter","khan","insufficient","highlands","peters","fertility","formulation","clever","primer","che","lords","bu","tends","fresno","enjoyable","handbag","crescent","bypass","freshman","ies","playground","negotiate","logout","sixty","exploit","orgies","boyfriend","permanently","concentrated","distinguish","ei","hogtied","projections","wl","spark","illustrate","lin","clipart","patience","securing","pathway","detectors","newsgroups","shallow","stir","spike","plated","jacques","drawer","ingredient","togo","spectra","lifting","judith","curtain","disclosed","davies","tactical","pilots","mailbox","copenhagen","expedition","pile","operative","humour","athlon","maturity","caller","iq","distortion","prosecution","het","landscaping","tonga","mol","imprint","korn","natalie","receipts","assisting","shirley","sanctions","directv","goodbye","viable","emerged","deviantart","defect","qa","poorly","goddess","backs","observers","magnets","formulas","spacious","shoulders","nas","argues","wade","soils","chapman","organs","det","loyalty","beloved","sometime","ballard","beating","faithful","hunks","appellant","libya","offence","xsl","invested","whatsoever","numbered","terminated","expands","lithium","sedan","pony","ctr","comprises","leap","bolton","founding","swan","planting","alphabetically","facials","covenant","dropping","calories","airways","archaeology","refill","reagan","sailor","fittings","lining","banquet","cares","sanctuary","flora","kazaa","einstein","pornstar","statue","hilary","quotation","equals","hardy","vcd","jumper","caravan","diagrams","harness","majors","headsets","manipulation","bells","vascular","alongside","impressions","yankees","toxicity","forwarded","sz","gal","transmitter","dorothy","freeman","denim","greenville","andre","scat","ems","neighborhoods","puppies","relaxing","delphi","trophy","emotion","buick","slipknot","nets","sights","uniforms","mst","residual","disasters","asterisk","versatile","liquor","kindergarten","profitable","wounded","clayton","bf","bash","derivative","suffolk","ngos","necklaces","storesshop","tot","occupancy","postgraduate","doses","educate","baked","glove","daytona","wastewater","prejudice","herzegovina","constructor","technicians","debbie","probable","issuance","sj","baldwin","mbps","incorporation","rem","evolutionary","arriving","decoration","nationals","trojan","assistants","counselor","spinal","ij","eliminated","alito","sooner","struggling","enacted","waterfront","tenure","plush","weber","diagnosed","biotech","unstable","turkmenistan","elk","woodland","iranian","nelly","fulfill","urged","reflecting","unsecured","brent","gaining","kyoto","cis","definitive","eb","appropriately","shifts","inactive","lansing","traveled","barcode","adapt","extracted","accession","patterson","xd","regulator","carriage","therein","terminate","rex","fuels","txt","postcode","traditionally","withdraw","soy","brett","makefile","anchorage","ansi","paula","vicodin","landmark","greens","neat","naming","stern","shawn","suv","lacrosse","bentley","bud","slaves","dentist","utilizing","mis","crafted","burkina","eritrea","bbq","tutor","idiot","comprised","winnipeg","charities","mickey","wh","debit","sebastian","aliens","domino","dmx","edits","unwanted","raven","defeated","strains","dwelling","slice","xr","tanning","bn","gambia","aspen","lacking","symbolic","noaa","cest","objectionable","angles","lemma","kyrgyzstan","pressures","webb","sensing","mediation","venus","postgresql","bump","cowboys","flames","primitive","kbps","auf","trac","stocking","esp","dolby","balloons","ecosystem","pkg","dashboard","malcolm","nikki","georgetown","technorati","esl","norwich","halls","alzheimer","decorations","pause","simplicity","postscript","dividends","relaxed","periodicals","pearson","demon","welcomed","jk","infinity","wk","handler","gabon","notation","chandler","aunt","interviewed","crow","semantic","dia","discontinued","concurrent","decides","caption","bargaining","globalization","atv","vga","atari","complain","pulmonary","adhesive","toledo","asses","altitude","compass","closet","sch","reebok","couch","evolved","downs","mfg","exceeding","jb","rogue","unfair","blogthis","electronically","inspirational","augusta","wilmington","infantry","faso","renowned","corridor","philosophical","scripture","celebrating","sahara","justification","rebuild","sdram","vacant","manuscript","fixing","motherboards","gram","blk","hiding","methodist","inherent","dye","sits","alphabet","shelves","toes","cleaned","honored","optic","hannah","jw","telephones","tailored","insect","frances","diaries","chili","grief","leicester","vodafone","sweat","dolphin","pendants","wonders","romanian","xt","ventilation","ucla","masks","celeb","bust","lateral","assoc","quake","palo","usability","alley","gardner","backyard","sanders","pathways","telegraph","pertaining","novell","memorable","refunds","newsroom","tina","professors","kia","monument","taxpayer","fb","formally","cola","twain","ile","boise","bsd","nevis","saab","dew","lavender","refinancing","justified","withdrawn","breeze","debates","gems","cert","buffy","doctoral","backpack","npr","identities","outgoing","mann","tajikistan","yankee","sheraton","outs","snacks","deficiency","booster","taxable","gum","progression","adv","saddle","malaria","loyal","torrent","imc","ufo","linksys","dentistry","renal","fedora","odyssey","spite","nero","capita","nyse","guideline","imply","inaccuracies","tendency","caledonia","freezer","wholly","chill","utilized","embrace","pcr","bnet","ein","binoculars","liner","manila","auxiliary","initiate","ua","elevated","purely","demographics","fry","lifts","vivid","enroll","allegations","stationary","corresponds","daemon","foil","whitney","celebrated","buddies","alarms","hunters","roi","allison","kc","crashes","stairs","outlines","steroids","kt","pogo","acted","konica","hotline","amps","byron","critique","accountants","coefficient","honestly","transvestite","upstream","skull","continuation","carnegie","digg","servant","falcon","jointly","canadians","avoided","comprising","tick","ladyboy","terrier","listened","explanations","renewed","hussein","incorporating","variant","riley","biochemistry","duplication","equatorial","critic","sediment","translators","squares","scottsdale","ninja","tj","avalon","deg","bot","lea","vans","od","voucher","tw","honeymoon","percussion","glue","wheelchair","gw","cone","margins","sands","survived","spinning","epidemiology","adequately","pentagon","spectral","diabetic","stressed","libdevel","prevalence","dominica","contaminated","fragment","dvi","finishes","lecturer","biomedical","embroidered","bucket","steak","gameboy","commits","cobra","subset","gucci","threw","sutton","djibouti","https","websphere","authorize","cheney","zombie","decorated","credited","cherokee","recycled","apo","ao","followup","recruit","simmons","nih","gals","hoc","hdd","bidders","wherein","simulator","appearances","performers","dessert","dissertation","exporters","walsh","ninth","mutant","nos","marry","blankets","enthusiasm","confusing","celebrations","approaching","bounce","ivan","spiral","ssh","governors","weakness","authoring","specializes","wills","katherine","atoms","jacobs","mauritania","tissues","reminded","irvine","drake","olds","ramp","jakarta","cynthia","roosevelt","practicing","schmidt","nicely","surprisingly","expressing","della","laurel","carolyn","rails","tl","pgsql","fried","cairo","ambulance","practically","traded","signaling","vivo","malls","domination","shrimp","jensen","chords","impairment","scooter","molecule","dedication","wap","desires","woody","dismissed","mcgraw","lr","cheerleader","cried","psychic","cracks","edu","lotion","analyzing","substrate","sincerely","mmc","beaten","piercing","ashanti","antilles","homemade","ukrainian","establishments","marginal","visions","efficacy","freshwater","topical","prestige","cocaine","accelerated","pinnacle","tucker","rms","recognizes","plugs","isdn","responsive","coded","supra","omitted","molly","proximity","ku","alcatel","belonging","unbiased","pear","suriname","chiefs","franz","collision","supplementary","parkway","femdom","palau","clue","scandal","duff","lodges","dangers","lys","ck","bonuses","scam","travellers","gia","scream","biking","discrepancies","pirate","microsystems","timeout","senses","aerosmith","repeats","resellers","willie","portfolios","rival","ops","slower","simulated","culinary","fairfax","beck","semantics","huh","scarface","accountant","beige","auditing","rolex","propaganda","amplifiers","offender","waterloo","warwick","coli","executable","pentax","restart","rounded","boarding","vanity","mitigation","tome","prof","overstock","homer","eps","daylight","macdonald","hmm","gases","dependency","dioxide","fireworks","genus","approached","catching","cutter","connects","ont","explores","liberals","aperture","roofing","dixon","elastic","melody","sins","cousin","hath","torque","recalls","consultations","memberships","debts","renting","icann","ticketmaster","cdc","meridia","phillip","burial","balcony","prescriptions","hsn","prop","avril","willis","myths","camden","coupling","knees","oncology","neglect","emerge","nf","winchester","clutch","shy","poets","woven","bloglines","auditorium","pedro","maid","sid","carrie","audioslave","towels","wikimedia","canterbury","lipitor","remodeling","trent","redhat","barber","intuitive","rigid","enom","sta","degradation","ret","haha","orthodox","erin","ferguson","coordinating","holistic","salsa","fragments","encarta","mariana","qualitative","claude","minorities","childcare","dvr","blown","diffusion","baton","cdn","polynesia","barton","umbrella","soundtracks","napster","rods","wong","stimulation","abbey","pigs","debugging","olivia","rechargeable","engineered","jerseys","refugee","pw","straps","maya","discourse","lancashire","superstore","headache","stained","marital","socialist","hex","wg","bruno","attracted","undertaking","slavery","notwithstanding","blogroll","evite","feasible","romans","micronesia","credibility","shores","fest","thames","flowing","dreamweaver","diets","montenegro","deed","sauna","whirlpool","perfumes","sustain","mechanic","bauer","eliminating","rejection","multiplayer","crt","caicos","bowls","qaeda","dissemination","shareholder","cardinals","kitts","cosmic","dawson","tivo","defective","deletion","lengths","beacon","hoover","ptr","macau","politically","elective","forensic","botanical","quartet","mudvayne","ceramics","suspense","drafting","cruel","observing","freestyle","advertised","commencement","southwestern","conform","helmets","organizers","firing","smartphone","eager","cmd","denise","hypertension","searchable","touching","aguilera","vacancy","servicing","papa","settlements","strawberry","chang","gloria","counselling","elevator","pupil","feast","ecards","maggie","redemption","profound","canton","nina","acura","registering","seth","warn","conservatives","clit","bonnie","laying","cops","provisional","compiling","fedex","strive","snowboarding","releasing","laserjet","martinique","shells","painter","cooker","ankle","peso","leagues","monkeys","historically","lego","transitions","prevented","digits","err","banker","sup","easiest","microbiology","borrow","internships","bamboo","lv","denotes","communicating","sgh","ki","vectors","decks","craigslist","vibration","stepped","vent","blunt","protector","hamas","aux","react","understands","rises","shane","issuing","heaters","accents","insane","buddha","voyage","een","rdf","colonel","transitional","mozart","acceleration","sketch","hoffman","bj","balances","firearms","nightly","visualization","pitt","deduction","dancer","coats","pol","capsules","hyde","firmly","doo","dots","pursuing","newswire","aston","hf","spermshack","mugs","brokerage","washed","overtime","staind","resonance","mosaic","rhodes","fiesta","wd","sourcing","vase","filings","forcing","fairs","flute","durability","boeing","sizing","exceeded","meadows","hindi","presley","harsh","outfit","godsmack","labeling","substitution","whois","burma","cease","deserves","aboard","paradigm","msc","irving","perfection","joints","overwhelming","linguistics","snmp","standardized","liu","poles","gta","bounds","lyon","nutrients","kosovo","santiago","vera","advising","altogether","devils","dignity","europa","barbuda","wondered","cheshire","boyd","sliding","accumulation","napa","descriptive","abt","inst","feasibility","nickelback","lj","negotiating","homo","pier","sioux","nazi","cote","premiums","jenna","arrays","lutheran","syllabus","rgb","fellows","valencia","superman","rodriguez","perkins","animations","ideally","activism","splash","fargo","chairperson","equip","saga","reged","leverage","probation","sgt","ast","gran","commissioned","hedge","ke","anguilla","fender","violet","dancers","mutation","radisson","envelopes","apc","alle","compulsory","hitler","favorable","rue","handset","preparations","maxwell","illustrates","inheritance","curry","vulnerabilities","pga","oblique","pearls","worms","activist","palestinians","satisfying","ldap","succeeded","prerequisites","maintainer","apples","elf","dewey","surviving","pouch","advent","proposes","hooks","ces","exploitation","singers","mayo","tasmania","mansion","benq","cha","surrender","lx","schneider","accumulated","arsenal","dub","screws","pyramid","enjoys","bv","hacking","stripe","knoxville","averages","peaks","tai","como","lisp","limousine","churchill","mentoring","pak","affirmative","keynote","mos","didnt","classrooms","planted","petitioner","residency","spoon","bombs","niche","deadlines","fortunately","tk","cigar","vis","calculating","erie","berkshire","bookshop","proportional","credentials","deprecated","nonetheless","municipalities","chin","locker","jenkins","squash","expectation","severely","spotted","curse","hifi","gf","ajax","coconut","interrupt","conductor","wont","liberation","forex","diagnostics","grandfather","removes","ew","luxurious","titan","dreamcast","tumors","booked","anita","indirectly","nile","vm","blessing","lumber","kyocera","pillows","portals","illustrator","asleep","potassium","prompted","shout","nudes","rationale","hubs","pasadena","presidency","abnormal","bissau","delicate","convince","whoever","subway","hpa","straw","lifted","mankind","uncertain","fgets","citrus","paramount","cameltoe","upright","breakfasts","inspectors","emergencies","reuse","ernest","sightseeing","shocked","therapies","alcoholic","bakery","lieutenant","orchid","histories","loses","widget","renault","atkins","variability","comoros","suede","observatory","soda","waited","preventive","peach","calculus","stefan","selector","gop","breathe","diaper","dunn","hotwire","ngo","smiling","ounces","pvt","economically","uncut","intact","noting","shifting","samurai","atp","moines","subtotal","coefficients","duplex","ivy","mvp","delegate","lightly","negotiated","jh","analyzer","herman","congestion","runners","stove","charset","clin","accidental","talents","nixon","refuge","brady","guadeloupe","nutrient","walton","zhang","underway","carved","ark","freak","obstacles","govt","cbc","preferably","bluff","excerpts","jasper","formatted","sed","newborn","sadly","laughed","gorillaz","avail","emerson","regulate","orchard","inhibitors","uu","mythology","prestigious","deploy","trousers","gameplay","hatch","replaces","tomb","regina","stein","shortage","privileged","spill","goodness","drift","extracts","professions","explored","autism","mysteries","fuller","taxpayers","martinez","bombing","decreases","wwe","metrics","winxp","crisp","inability","cor","goo","coronary","bldg","mediated","prom","scans","keeper","reinforced","johannesburg","spells","specifying","vaginal","buddhist","isps","inevitable","etiquette","rookie","environ","nic","theatrical","coloured","births","kr","cubs","interdisciplinary","wheeler","ritual","miguel","kerala","pulp","onset","interpreter","enzymes","specimens","initiation","analytics","assay","jacuzzi","reconciliation","pots","lesbianas","recognizing","parser","leigh","razr","slam","jt","respects","tents","plaque","accounted","deposited","lowe","beavers","crib","styling","snack","defending","pulls","autonomous","weezer","granting","motoring","appropriation","randomly","condensed","philippine","theological","quietly","semiconductors","scenery","coca","acs","peugeot","bollywood","mentally","horoscopes","drying","assemblies","noun","xmas","silicone","collateral","cpa","learner","welcomes","dn","swallow","tara","transplant","scoreboard","proliferation","usenet","squid","marines","hw","lighthouse","proves","customised","trilogy","crab","jen","brightness","maurice","brooke","consumed","maxim","hike","bore","imdb","depreciation","clic","technically","ars","pharmacist","marley","enjoyment","typepad","cows","xs","deliveries","recruiters","austrian","correspond","slate","suzanne","confined","screaming","inhabitants","straightforward","delighted","cygwin","morton","peel","gprs","cue","jupiter","simultaneous","monopoly","png","pornography","debris","han","intentions","robotics","pagan","chopped","widow","contexts","sac","peg","randall","benson","sleeves","troubled","footnote","vibrant","evolving","sweater","approximation","skies","barrett","init","burners","alison","fitzgerald","kicks","disappeared","canoe","svn","sovereign","reminds","organism","corrupt","violated","correspondent","drought","bake","hurricanes","oslo","symptom","laughter","foreclosures","propagation","audits","ignorance","pesticides","explosive","inventor","scaling","juicy","fave","residues","ashlee","moody","viet","fashioned","grains","vicinity","thyroid","purification","heal","orbitz","southeastern","wizards","horoscope","invasive","prosperity","rainfall","helsinki","hardback","mum","launching","vuitton","nextag","pedal","inconsistent","plantation","storing","asa","tote","jumped","seemingly","tuned","narnia","passionate","alfa","staples","twp","mayer","backward","sour","geoff","rename","atx","markup","combustion","breakthrough","scrap","ietf","administer","bilateral","bella","blondes","beneficiaries","disposable","williamson","sock","gentlemen","copier","uncategorized","terra","literal","questioned","guiding","charcoal","xm","vapor","beware","aloud","glorious","geforce","overlap","handsome","defaults","foreclosure","clarification","grounded","bail","goose","espresso","fn","judgement","cruiser","hendrix","cumberland","gifted","esteem","cascade","endorse","strokes","shelby","hen","homeowner","ancestry","mib","dolphins","adopting","landed","nucleus","tees","detached","scouts","warsaw","ib","mist","glu","winnt","verb","tec","chic","hydro","nonlinear","spokane","objection","phosphate","playa","gh","noisy","csi","abide","radioactive","sentinel","birthdays","desserts","doi","socio","pcmcia","preserving","vest","neal","economist","grooming","meridian","marriages","regret","validate","stakes","rotating","nederlands","brigade","movable","doubles","bst","bliss","filmography","humiliation","tens","litter","reflective","outerwear","abbreviations","executing","greenwich","flooding","parse","rugged","jelly","dsp","implementations","grandmother","renovation","puma","appoint","attendees","panthers","perceptions","greenwood","ignition","humble","toc","downstream","petrol","midway","mania","edwin","webcasts","ax","accelerator","masterbating","clare","flyers","recognise","tacoma","hostile","aphrodite","radiology","establishes","whites","rant","trapped","bolts","diplomatic","locals","fringe","linguistic","internally","planetary","mms","tungsten","typed","desc","datasheet","laurent","shutdown","ego","manuel","xenical","computerworld","gaza","influenza","gill","tattoos","rude","sang","steele","citing","viewpoint","peptide","nay","sweatshirt","hassle","regents","servants","meanings","conception","unemployed","heavenly","gn","exeter","docket","amusement","dll","elsevier","nordic","middlesex","curl","privat","albanian","overflow","geometric","hastings","subsidies","taxonomy","thirds","deli","willingness","intern","implicit","nsf","patriotic","simplify","darling","schwartz","satan","ornaments","oppose","sata","terrific","xxxx","megan","allergies","definite","bangalore","congregation","regiment","cheer","everett","reviewers","clutter","misleading","marty","predator","vine","vale","whereby","deceased","sparks","xlibs","belgian","adolescents","djs","simpler","captures","coventry","capitalism","hancock","falkland","clamp","cur","pricegrabber","mammals","grape","cloning","args","madden","russ","peppers","deeds","lively","inequality","smugmug","educator","premature","visually","tripod","immigrant","alright","laguna","limo","demonstrations","obsolete","aligned","rust","lon","pesticide","interfere","traps","shuffle","wardrobe","vin","transformers","successes","racer","fabrication","guilt","sweep","nash","exploited","avid","outpatient","bladder","lam","inflammatory","iss","immunity","encrypted","bets","wholesalers","doyle","ducks","coldfusion","dcr","shooter","switchboard","paints","vince","neighbourhood","cheating","carr","fade","fluorescent","tastes","cookware","storms","lavigne","param","smiled","jurisdictions","scrutiny","regeneration","lunar","differentiation","shields","environmentally","nonsense","invented","gradient","ncbi","inserts","kvm","elaine","programmable","posed","subjected","tasting","bibtex","chemotherapy","gwen","mob","expose","borrowing","arises","imf","vr","precautions","branded","dysfunction","manning","lisbon","forks","monk","boxer","shining","livejournal","diazepam","weigh","rodeo","clerical","voyager","hobart","sampler","moose","jovi","timetable","dorset","corrosion","positioned","checker","buenos","workstations","conscience","crush","cathy","mystic","solicitation","darren","cmp","rectangular","fischer","pooh","enthusiast","udp","positively","sts","shaping","ich","afghan","inspire","paulo","torn","meantime","pumping","patented","revival","disappear","lever","redundant","regency","milfseeker","tasty","sbc","midland","gag","synchronization","mccarthy","informatics","oakley","heck","rants","tarot","didrex","brenda","civilians","bark","carts","wasted","purdue","cocoa","invites","cushion","reversed","lynx","goa","figurines","footer","maternal","specimen","jedi","seamless","ancestors","panther","mixes","graves","branding","ghetto","thr","examiner","vineyard","meadow","panty","feeder","mercer","roms","goodman","listener","subunit","chloride","awaiting","kane","becker","aires","bulls","orion","commercials","councillor","regulators","hurry","influential","clarkson","carlson","yy","beneficiary","benchmarks","hanson","ug","offspring","emi","panorama","retrieving","roth","odor","demanded","reactor","kiribati","wastes","telnet","clash","biker","fidelity","parked","sis","financials","castro","flew","peanut","holden","ale","sem","converters","nauru","rhapsody","trumpet","solitaire","decreasing","freezing","kaiser","dishwasher","rcs","wallis","criminals","neurons","ios","retire","rumors","accomplishments","emergence","feminist","theatres","apex","crimson","compassion","yds","needing","twentieth","ive","ecosystems","pronounced","extensively","stain","conrad","wished","transient","kicked","coloring","curb","gadget","cctv","leukemia","reign","trivial","deco","ticker","coke","habitats","clauses","baron","remover","sensible","unlawful","bates","incorporates","brasil","webs","swinging","accountable","thrust","proving","unicode","opposing","prod","novice","spreadsheet","hewitt","lowering","dei","delightful","cane","cruising","fury","personalities","discography","stiff","todo","encoded","researching","noah","wore","christchurch","pediatrics","traces","rabbi","sushi","puffy","asap","weston","headings","enthusiasts","ridiculous","scattering","secretaries","onsite","mapquest","contracted","elbow","fights","deleting","compilations","therapists","appealing","scholarly","detailing","stark","lifestyles","roberto","dst","strongest","hammond","swimwear","padded","applet","pricetool","circa","revise","contributes","threesomes","surroundings","proficiency","quinn","uranium","honours","consolidate","daniels","billions","hut","daewoo","antigen","ultrasound","stafford","mgmt","procedural","labrador","refusal","lima","suppression","weaver","cern","readiness","secular","macros","majesty","msa","fishery","teresa","distributing","estimating","outdated","aussie","advisories","dues","pewter","lendingtree","belmont","distress","pumpkin","notably","intends","trevor","homosexual","garment","acad","bilingual","barbecue","localization","supplying","secondly","razor","cough","cerebral","grandma","customization","gigs","indexing","lori","oceans","displacement","spacecraft","ivoire","backwards","arrows","volunteering","montserrat","telecommunication","presumably","coatings","eureka","plea","constructive","bundles","pcb","sdk","tibet","preparedness","pres","isles","stretching","ovens","systemic","garrett","esther","playoffs","abundant","deductible","adaptors","priests","accompany","compares","forecasting","hesitate","inspiring","specialize","prey","deposition","drm","laurie","tas","zodiac","pavement","enya","masterbation","tubing","keller","pedestrian","fencing","bloomington","artery","conditioner","plaintiffs","inlet","rub","violate","stimulate","realise","fluids","conveniently","lick","vanessa","gov","stealth","nucleotide","ter","ness","bronx","listmania","repayment","middot","netgear","canopy","gloss","panda","crc","whip","symbian","porch","pertinent","lifelong","emailed","promoter","chf","collegiate","constants","construed","interchange","remotely","clr","fletcher","concise","isuzu","fibers","handful","brains","curtains","eaten","indigo","retaining","kelley","autobiography","conditioned","webring","prohibition","motions","redirect","interoperability","msrp","tuvalu","shampoo","emphasize","excite","rebels","neoplasms","artifacts","believing","vac","hilarious","salisbury","pseudo","gu","quoting","sinks","steep","dinar","dynasty","creed","carat","nan","microphones","nobel","raiders","galaxies","spreads","verlag","elegance","volatile","pointers","sensory","scrapbook","dummies","throne","magnesium","pagina","kenwood","chartered","slopes","socially","unfortunate","seized","roundup","territorial","leases","imac","consisted","randolph","faxes","plump","uss","memoirs","alkaline","expire","och","wwii","midst","methyl","campuses","borne","forgive","ramada","competitor","mansfield","neighbours","tesco","marvin","dba","architectures","conversions","acdbline","usable","tempo","getty","mutations","cdr","readable","almanac","conway","ay","gail","msi","responds","denote","slayer","payne","prog","firewalls","tester","polling","fifa","purchaser","bins","relies","inserting","tibetan","prepares","concludes","consumables","waterford","rodney","cylinders","mus","selects","fulton","directing","nationality","highbeam","msdn","statistically","torch","zurich","stretched","depressed","mps","encounters","haunted","spares","symmetry","agp","bout","cont","adverts","programmed","lohan","salons","olympia","hank","negligence","unclear","screened","helper","carlisle","aromatherapy","rancho","transferring","nederland","stockton","stepping","hacks","clearwater","attic","trustpass","topology","appetite","sensation","piper","airborne","morality","honorable","wealthy","handicap","skinny","sewage","endowment","demonstrating","antennas","sundance","lifecycle","dhcp","avec","trucking","sonoma","esta","defender","amos","iraqis","shortcut","wretch","sunlight","stems","racist","wo","profitability","unc","fairmont","ventura","convey","ang","evergreen","globally","bearings","govern","feather","fond","sore","aaliyah","fiat","reboot","sixteen","newsgroup","blinds","audiovox","traits","tightly","graded","phuket","successor","jf","intrusion","sickness","guiana","underneath","prohibit","metabolic","noel","cans","abused","sarasota","billed","lim","avery","toons","danielle","brushes","tenth","anthology","prosecutor","smiles","merged","auditors","grandchildren","exc","desks","capsule","aided","relied","suspend","eternity","mesothelioma","trafficking","introductions","weighing","eff","currents","bizjournals","michele","kk","aide","kindly","cutie","nes","protests","sharks","notch","minors","dances","revealing","reprinted","fernando","mapped","resurrection","lieu","decree","tor","creampie","seoul","printf","columnist","discovering","tuberculosis","lacks","horizons","transplantation","jerome","daytime","elaborate","contour","gamble","fra","descent","nwt","gravel","analyse","rammstein","disturbing","judged","shutter","illusion","ambitious","scrapbooking","ole","notorious","ibid","residue","reds","enlarged","stephens","transforming","sequential","stripping","uniquely","bart","assert","goodies","fluctuations","bowie","auth","archaeological","inspect","thrice","babylon","gina","sugababes","edison","casualty","rsa","rcw","musings","whistler","poses","airfares","huntsville","ths","noir","eli","layouts","evan","servicemagic","mushroom","designate","scent","sequel","gymnastics","titanic","knob","wolves","exquisite","herpes","upward","sentenced","dundee","newsgator","principe","contractual","acquiring","judging","unchanged","kicking","meg","akron","fines","grasp","streak","ounce","thirteen","bh","tragic","theodore","buena","irrelevant","professionally","liberties","sounding","rebounds","milano","compressor","toast","happily","hooked","samantha","shrink","knox","khz","webmail","carcinoma","taipei","unesco","mutually","stance","aps","kumar","beaded","remembering","boca","exodus","compartment","gemini","kinky","brittany","dove","testified","iis","cunningham","derive","affinity","presbyterian","supervisory","pretend","ostg","buddhism","kl","amnesty","chiropractic","borrower","gloucester","warrants","owens","fairness","needles","coll","throughput","quota","netbsd","discreet","misplace","versa","imp","oi","serviced","mack","pu","sung","lowell","whichever","starr","elliot","opener","uae","vaccines","chooses","tuscany","jigsaw","jumbo","crowded","tickling","unspecified","wee","jsp","turbine","unreal","wounds","percentages","advisers","manufactures","physiological","lett","maths","addison","charters","generalized","unprecedented","probes","frustration","flint","dummy","financially","awake","sanitation","americana","swivel","ally","dissolved","cleanliness","complexes","kung","varsity","collectively","insurer","croatian","inhibition","multicast","certifications","burnt","solidarity","frustrated","muhammad","alma","pradesh","ger","px","hanover","inverse","clifton","holt","isis","verdict","nominee","medals","proton","dickinson","christi","lister","recurring","studs","allegedly","rhetoric","modifying","incubus","kaplan","impulse","surveyed","creditors","dull","tis","cabins","commenced","ballroom","employing","satellites","ignoring","linens","stevenson","coherent","beetle","converts","majestic","bicycles","omni","roast","testers","debuginfo","complainant","inhibitor","clifford","knowledgeable","critically","cy","composers","localities","owe","jimi","hummer","reciprocal","accelerate","hatred","telefonsex","questioning","putative","manifest","indications","petty","permitting","hyperlink","presario","motorsports","som","behave","getaway","bees","robbins","zeppelin","felix","shiny","carmel","encore","smash","angelina","kimberly","unsure","braun","destructive","sockets","claimant","dinosaur","psa","tac","ample","countless","ashland","energies","dlp","repealed","royce","listeners","abusive","sophomore","antibiotics","landfill","warehousing","filesize","merits","scarf","strangers","garland","voor","celebrex","verisign","riviera","apprentice","obscure","napoleon","registrations","wavelength","glamour","slashdot","transvestites","hated","cheerleaders","sigh","trolley","principals","sidney","friedman","coolpix","spicy","blocker","tawnee","frankly","hud","chronological","mov","entrepreneurship","itinerary","fools","beard","discoveries","percentile","linkage","economical","miniatures","wedge","adjusting","mock","peggy","bats","patriots","ruins","lh","sheila","ripper","dependencies","afp","kd","accomodation","benton","mcafee","chateau","denis","counselors","homestead","competitiveness","burger","microscopy","changer","sergeant","melt","syrian","hyper","madthumbs","linkin","gmail","ned","cypress","courtney","cites","utf","scooters","reserveamerica","organisational","prospectus","ezine","protectors","reactive","interiors","encouragement","clipboard","disadvantages","gamer","alexa","abbott","tailor","pollutants","directorate","chocolates","faux","supervised","interpreting","savvy","pascal","tha","serenity","uploads","ore","pant","sheridan","gallons","attainment","sanitary","terri","cooperate","dreaming","norms","implants","fortunate","alibaba","mushrooms","hormones","hype","interpretations","geoffrey","faults","addr","nfs","silva","grease","diablo","urinary","cairns","institut","premise","epidemic","prima","condoms","rite","directives","cinnamon","zelda","lac","discharged","alba","underworld","variants","fetal","palms","lawsuits","seated","lattice","dong","realization","reportedly","absorbed","sirius","chord","edi","kudoz","vous","turf","asphalt","replay","improper","flavors","dilemma","ig","rebuilding","livingston","quickcheck","commenting","shifted","tangible","smoked","hawks","ziff","placebo","irons","comet","berg","baltic","corrective","competency","muse","probing","teachings","tyne","lotto","fowler","xv","youngest","contingent","refreshing","textures","pid","syrup","xii","warmth","hawkins","dep","lust","correlated","augustine","dominion","verses","seagate","nanotechnology","astronomical","solvent","toggle","luna","amplitude","aesthetic","commercially","emc","dion","wolfgang","spacing","frameworks","completeness","irregular","barker","solids","mergers","capturing","filtration","certify","gpa","consulted","realised","cpus","jude","eighteen","singular","incremental","jennings","demons","unacceptable","redistribute","coping","corr","baxter","outbreak","abdominal","sbin","deficiencies","curved","milestone","erase","lien","nip","bites","prose","marx","incidental","toni","arguing","vein","scalable","hale","ji","swear","intra","bel","clown","spontaneous","summers","taboo","equestrian","wetland","olson","methodologies","malicious","consume","amazed","fourteen","legislators","volcano","capacities","fremont","skeleton","someday","tsp","sha","suspects","displaced","sounded","exporter","honesty","dwarf","mri","hum","bis","northeastern","ifdef","shocks","rewarding","killers","battalion","multicultural","lasers","candid","schooling","dataset","thornton","schoolgirl","caesar","savers","powerpc","pines","steelers","stellar","davenport","locating","monogram","philippe","enhances","aix","fucks","relational","ornament","graffiti","cassettes","pussies","urges","sophie","doesnt","tiff","cnc","refrigeration","attacking","microscope","houghton","countdown","threaten","decker","natl","bait","extern","badges","enron","kitten","codec","broadcasts","brides","dent","checksum","stealing","bullets","emphasized","glossy","informations","haired","directional","breeders","alterations","pablo","lethal","biographical","confirms","cavity","molded","vladimir","ida","probate","terrestrial","decals","completes","beams","props","incense","formulated","dough","stool","macs","towing","welch","rosemary","millionaire","turquoise","archival","seismic","exposures","baccarat","boone","substituted","horde","paperwork","mommy","teenager","nanny","suburb","hutchinson","smokers","cohort","succession","declining","alliances","sums","lineup","averaged","hotspot","bellevue","glacier","pueblo","hj","req","rigorous","gigabit","worksheet","allocate","relieve","aftermath","roach","clarion","override","angus","enthusiastic","lame","continuum","squeeze","feng","sar","burgundy","struggles","pep","farewell","soho","ashes","vanguard","nylons","chipset","natal","locus","msnbc","hillary","evenings","misses","troubles","factual","carisoprodol","tutoring","spectroscopy","gemstone","psc","phonephone","elton","purity","shaking","unregistered","witnessed","cellar","moto","gonzalez","friction","prone","valerie","enclosures","dior","mer","equitable","fuse","lobster","pops","osha","judaism","goldberg","atlantis","amid","onions","preteen","bonding","insurers","prototypes","corinthians","crosses","proactive","issuer","uncomfortable","sylvia","furnace","sponsoring","poisoning","doubled","malaysian","clues","inflammation","rabbits","icc","transported","crews","easton","goodwill","sentencing","bulldogs","worthwhile","ideology","anxious","tariffs","norris","ly","cervical","baptism","cutlery","overlooking","tallahassee","userpic","knot","attribution","rad","gut","staffordshire","factories","acta","swords","advancing","yep","timed","evolve","yuan","iec","differs","esa","suspicious","leased","subscribed","tate","starters","dartmouth","brewing","coop","uml","bur","blossom","scare","confessions","bergen","lowered","kris","thief","prisons","pictured","feminine","sizeof","grabbed","rocking","spi","nichols","regs","blackwell","fulfilled","sweets","nautical","imprisonment","employs","gutenberg","bubbles","ashton","pitcher","shinedown","standby","judgments","muscular","motif","illnesses","plum","saloon","prophecy","loft","arin","unisex","historian","wallets","identifiable","elm","facsimile","hurts","ethanol","cannabis","folded","rsvp","sofia","dynamically","comprise","grenadines","lump","constr","disposed","subtitle","chestnut","librarians","engraved","halt","alta","manson","autocad","pastoral","unpaid","ghosts","powerbook","doubts","locality","substantive","bulletins","worries","hug","rejects","spear","nigel","referee","transporter","jolie","swinger","broadly","ethereal","crossroads","aero","constructing","smoothly","parsons","bury","infiniti","blanc","autonomy","bounded","ppl","williamsburg","insist","birch","supp","slash","snyder","budgeting","exercised","backpacks","detecting","resale","mikes","howell","digestive","scalar","entertain","cinderella","unresolved","sesame","hep","duct","touches","seiko","electromagnetic","arial","tos","joanne","housewife","zoofilia","hcl","pursued","validated","lend","sco","corvette","yachts","stacy","christie","unrelated","lois","levi","annotate","stimulating","mont","joomla","misuse","helix","cosmos","speculation","sx","dixie","pans","enforced","legion","env","fulfillment","biomass","assertion","phs","hierarchical","lesions","shook","lincolnshire","financed","dismissal","surnames","mah","reconditioned","shocking","allergic","overland","prolonged","isaiah","backbone","rk","abn","unanimously","eliminates","sausage","addict","matte","neighboring","uncommon","centralized","stratford","heidi","melanie","objections","unpublished","ames","slaughter","enlightenment","pistol","juniors","rockets","secunia","metering","seymour","genetically","zebra","runway","arithmetic","supposedly","admits","bombay","originals","enrichment","chennai","milford","buckle","bartlett","fetch","kitchens","ions","asshole","wat","rey","divers","faroe","townsend","blackburn","glendale","speedway","founders","sweatshirts","sundays","upside","admiral","yay","patron","sandwiches","sinclair","boiler","anticipate","activex","logon","induce","annapolis","padding","recruiter","popcorn","espanol","disadvantaged","trong","diagonal","unite","cracked","debtor","polk","mets","niue","ux","shear","mortal","sovereignty","supermarket","franchises","rams","cleansing","mfr","boo","hmmm","genomic","gown","helpdesk","ponds","archery","refuses","excludes","afb","sabbath","ruin","trump","nate","escaped","precursor","mates","adhd","avian","exe","stella","visas","matrices","anyways","xtreme","passages","etiology","vu","cereal","comprehension","tcl","sy","tow","resolving","mellon","drills","webmd","alexandra","champ","personalised","hospice","zerodegrees","agreeing","qos","exhibitor","rented","deductions","harrisburg","brushed","augmentation","otto","annuity","assortment","credible","sportswear","ik","cultured","importing","deliberately","recap","openly","toddlers","astro","crawl","chanel","theo","sparkling","jabber","hgh","bindings","hx","convincing","rotate","flaws","este","tracing","deviations","incomes","fema","subwoofer","amortization","neurology","ack","fragile","jeremiah","sapiens","nyt","olsen","serbian","radiator","hai","competencies","restoring","sanchez","rushing","behold","amherst","alteration","hotspots","trainee","nielsen","podcasting","murdered","centennial","tuna","bluegrass","hazel","wipe","ledger","scarlet","crushed","acronyms","laughs","connie","autographed","referendum","modulation","statues","depths","spices","communion","loader","uncertainties","colonies","followers","caldwell","latency","themed","messy","squadron","bei","dmc","rupee","ments","subsidy","demolition","irene","empowerment","felony","lungs","monuments","veronica","filtered","replacements","growers","vinci","subtitles","adj","gcse","haul","acupuncture","workload","acknowledgement","highlighting","duly","roasted","tenders","inviting","rig","ov","grassroots","mick","gentoo","redevelopment","mustard","strait","masterpiece","obey","cellphone","donkey","sax","jacks","conceived","triggered","boasts","praying","oss","multiply","intercourse","frontgate","radial","mare","routinely","instructed","stole","kirby","armour","summarized","avalanche","asc","northampton","uploading","manuscripts","managerial","nsu","cary","celine","exhibited","disciples","shaving","finepix","wks","bishops","kite","destroying","humorous","tonnes","hypermail","thunderbird","faa","corona","heap","griffith","investigative","letras","bylaws","erection","quasi","wmv","lao","energetic","disturbance","saunders","ribbons","jew","facesitting","exile","breastfeeding","bilder","reside","mccartney","anglo","cashier","kathryn","jaw","butterflies","eats","randomized","knots","flea","motivational","offences","anton","pals","gratuite","gerry","celebrates","hail","armenian","longitudinal","historians","realities","kappa","mentions","samson","neuroscience","blender","jumps","fleming","blaster","optimistic","remediation","wasting","decoder","genocide","acclaimed","seldom","heathrow","indy","morrow","pantera","glitter","giovanni","sidebar","authored","lasted","snoop","awhile","winery","rbi","scaled","contingency","photon","wiltshire","vague","overlay","wraps","constituents","rusty","pharma","herd","handicapped","exported","fayetteville","lag","champaign","warns","fyi","xc","pakistani","harmless","ics","apa","bitches","sting","urbana","bravo","believers","diagnose","secsg","franco","announcing","dispersion","curiosity","trivium","amature","showroom","cx","swarovski","resting","missiles","persistence","coarse","continents","liter","carpets","recovering","submarine","akon","blessings","brendan","prevailing","originated","axe","condosaver","sculptures","amex","intrinsic","classicvacations","blackpool","thoughtful","nicht","archer","hertfordshire","fh","inuyasha","nominees","warmer","cuz","viewsonic","dryers","calf","fujifilm","basil","ams","hallmark","counterparts","paced","engl","grouped","dominate","asians","orient","contra","damaging","populated","seether","renee","boiling","journeys","milestones","parkinson","parsing","splitting","mclean","derbyshire","checkboxes","abandon","lobbying","rave","ej","dy","mgm","cigars","cinemas","islander","encoder","nicolas","inference","ras","recalled","importers","impressum","transformer","weiss","declarations","rib","phe","chattanooga","giles","maroon","drafts","excursions","jerk","kontakt","shack","ers","marrow","kawasaki","licences","bose","tavern","bathing","lambert","epilepsy","allowances","fountains","goggles","ses","unhappy","clones","foregoing","crossover","situ","specificity","certainty","sleek","gerard","runoff","osteoporosis","approvals","antarctic","ord","successive","neglected","ariel","bea","monty","cafes","jukebox","classmates","hitch","fracture","ama","nexus","cancers","foremost","nineteenth","chesapeake","tango","melting","mahogany","actresses","clarence","ernst","garner","buster","moderated","mal","nassau","flap","ignorant","aba","allowable","karate","compositions","sings","marcos","sorrow","carte","qb","canned","collects","treaties","endurance","optimizing","teaspoon","switchfoot","coldplay","insulated","dupont","harriet","philosopher","rectangle","woo","queer","pains","vioxx","decatur","wrapper","tty","ahmed","bsc","buchanan","drummer","sobre","celexa","guitarist","symmetric","ceremonies","satisfies","kuala","appellate","comma","bbb","geeks","conformity","jg","avant","repec","insightful","supper","fulfilling","hooded","unrated","diva","adsense","instability","seminary","exemptions","integrates","presenter","csa","offenses","emulation","lengthy","sonata","fortress","contiguous","bookstores","perez","cimel","inaccurate","hvac","explanatory","leica","settlers","stools","ministerial","xavier","agendas","torah","fao","publishes","stacks","owning","nws","andersen","busch","armani","bipolar","sermon","facilitating","complained","ferdinand","taps","thrill","lagoon","undoubtedly","menopause","inbound","withheld","insisted","shortlist","gainesville","tiava","eclectic","reluctant","headphone","regimes","headaches","ramsey","oath","readme","pigeon","rivals","freed","binder","xemacs","constrained","parrot","magnum","invoked","invaluable","helicopters","keystone","inclined","ngc","gala","intercontinental","cheek","traction","utterly","workspace","customizable","softcover","gavin","illuminated","realtime","lasts","gloucestershire","electrons","psychologist","dane","claudia","perpetual","subsystem","appl","kinetic","caffeine","solicitor","clustering","xf","glimpse","nib","verbatim","innocence","httpd","quicker","grandparents","cardboard","attributable","sketches","angelo","tertiary","exhausted","smarter","slac","shelters","attain","dora","calorie","inconvenience","tang","graphite","vaccination","stroller","farther","bowel","sweaters","chats","mafia","riot","fats","futuna","mandarin","dungeon","predictable","germans","lilly","shire","susceptible","mosquito","kashmir","insest","lyons","skyline","sulfur","scams","lipid","putnam","corpse","speedy","ming","tao","quot","ritz","networked","localhost","lush","barrels","transformations","cabling","analogue","werner","clyde","stills","perimeter","biased","cardiology","playoff","honorary","sti","irwin","brewer","chiang","exchanged","payload","adhere","fran","merrill","oldsmobile","grilled","rafael","ccc","enquire","toilets","mains","whales","misty","lindsey","parity","partitions","grim","conserved","searchsearch","hubbard","rewrite","vending","prism","chasing","keygen","janeiro","flop","aggregation","shelley","batting","borrowed","heh","transexuals","rests","toss","prentice","depicted","grapes","proposing","cumbria","winding","diaz","ripped","vegan","congressman","cobalt","pity","recombinant","ubuntu","downward","superstar","closeout","corel","kayaking","synergy","eta","catalogues","aspire","harvesting","garfield","groom","jewels","saturated","georges","backpacking","quincy","accidentally","doughty","bonded","sticking","dudley","osama","weeds","stripped","oprah","inflatable","beers","clive","fixture","glassware","canary","steadily","amc","imagined","darby","woke","kos","fills","proportions","grips","clergy","coursework","solicitors","kayak","moderately","mayotte","altar","salvage","repetitive","stanton","creators","gears","orbital","musicals","kilometres","cuff","lithuanian","amatuer","repeating","empires","profiling","reps","hn","oyster","sturdy","sequencing","massacre","undergo","panoramic","risen","blended","deskjet","rhino","polynomial","tau","nsa","imperative","stakeholder","beg","digging","lantern","catches","evangelical","eaton","ruler","signifies","henri","stochastic","psu","tokens","santana","kidding","piping","swept","swansea","airmail","staring","seventy","problematic","troop","arose","decomposition","chatham","roadmap","ogg","becky","lesbo","farrell","elders","interpreters","supporter","acknowledgements","klaus","tnt","skincare","conquest","heroin","repairing","mandated","workbook","assemble","xslt","hogan","omg","whistle","sulfate","dresden","timeshare","diversified","oldies","fertilizer","complaining","analytic","predominantly","amethyst","debra","woodward","rewritten","cdrom","concerto","adorable","ambition","torres","apologize","cle","restraint","thrillers","fortran","eddy","condemned","berger","timeless","parole","corey","kendall","spouses","slips","vv","ninety","tyr","trays","stewardship","cues","esq","bioinformatics","kisses","kerr","regulating","flock","exporting","arabian","chung","subpart","scheduler","bending","boris","hypnosis","kat","ammunition","vega","pleasures","shortest","denying","cornerstone","recycle","shave","sos","lsu","sexe","disruption","galway","colt","artillery","furnish","precedence","gao","applicability","volatility","grinding","rubbish","missionary","knocked","swamp","uid","pitching","hoteles","fav","bordeaux","manifold","wf","tornado","disneyland","umd","gdb","possessed","upstairs","bro","turtles","offs","listserv","fab","vauxhall","cond","welcoming","learns","manipulate","dividing","hickory","renovated","inmates","tokelau","conformance","slices","diecast","bittorrent","cody","frankie","oa","lawson","quo","iu","vf","alprazolam","damned","beethoven","faint","rebuilt","proceeded","collaborate","lei","tentative","peterborough","fierce","jars","authenticity","hips","rene","gland","positives","wigs","resignation","striped","zion","blends","garments","fraternity","hunk","allocations","lymphoma","tapestry","originating","stu","chap","blows","inevitably","rpc","freebies","converse","frontline","thb","tele","gardener","imap","winamp","winnie","ita","higgins","stoke","idg","warwickshire","polymers","penguins","attracting","grills","jeeves","harp","phat","zz","escrow","lumpur","wes","dds","denton","anthem","tack","whitman","nowadays","woodstock","infospace","sack","inferior","surfers","abuses","inspected","deb","jockey","kauai","licensors","indicative","cpc","stresses","incumbent","ithaca","webhosting","edmund","peoria","upholstery","aggression","peek","alr","practiced","ella","casualties","ipsec","bournemouth","sudoku","monarch","undef","housed","administering","temptation","havana","roe","campground","nasal","sars","restrictive","costing","ranged","cme","predictive","vlan","aquaculture","hier","spruce","paradox","sendmail","redesign","billings","jeanne","nitro","oxidation","jackpot","marin","halfway","cortex","entitlement","amending","conflicting","georgian","compensate","recherche","loser","secs","mixers","accountancy","claus","policing","braves","cracking","sued","shoots","michaels","interrupted","hemisphere","miranda","clover","ecc","kj","kindness","similarities","kv","hipaa","porto","neutron","duluth","directs","jolly","snakes","swelling","spanning","politician","femme","unanimous","railways","approves","scriptures","misconduct","lester","dogg","folklore","resides","wording","obliged","perceive","rockies","siege","dimm","exercising","acoustics","voluntarily","pensacola","atkinson","crs","condominium","wildcats","nord","exhibitors","truths","ssi","grouping","wolfe","redwood","thereto","invoices","tyres","westwood","authorizing","enamel","toby","gly","radiant","estonian","virgins","firstly","martini","butte","bomber","reeves","songwriter","suspicion","disadvantage","bastard","shania","coaster","spends","hicks","typedef","pratt","pedigree","strippers","macmillan","fraudulent","aac","woodworking","sherwood","forgiveness","cbd","almond","pricerunner","afl","catalytic","har","petitions","francais","trenton","chalk","omar","alexis","bethesda","privatization","sourceforge","sanford","axle","membranes","puppet","testosterone","cultivation","nunavut","surveying","grazing","biochemical","pillar","mirage","lennon","questionable","seaside","suitability","precinct","renamed","cobb","lara","unbelievable","soluble","piracy","rowing","siding","kx","hardest","forrest","invitational","reminders","negro","blanca","equivalents","johann","handcrafted","aftermarket","pineapple","fellowships","freeway","wrath","opal","simplest","patrons","peculiar","toon","europeans","commence","descendants","redmond","safeguard","digitally","lars","hatchback","rfp","obsession","grind","albeit","billiards","coa","clint","bankers","righteous","eo","redistribution","freaks","subclass","rutgers","tra","sampled","sincere","deploying","interacting","roanoke","intentionally","blitz","tended","censorship","cactus","viva","treadmill","fiberglass","attained","blew","howe","nap","osaka","splendid","janice","personalize","lava","leonardo","sucked","scissors","broncos","jorge","cooks","sharply","granada","laurence","rebellion","rainy","tho","regent","evelyn","vinegar","vie","classifications","diggs","rafting","pluto","gil","sle","vail","jv","fisherman","misery","undergoing","limerick","safaris","contaminants","envy","scr","mitch","sweeping","healthier","ussr","mailer","preface","jameson","grievance","liners","asheville","unread","sentiment","pencils","galloway","quinta","kristin","forged","bistro","viola","lw","voodoo","disclosures","provence","caching","computerized","rustic","rumor","dillon","shah","eleanor","deception","volts","conducts","divorced","rushed","excalibur","bots","weighs","sinatra","magnolia","diver","disappointment","castles","notions","plateau","interpersonal","dexter","traumatic","ringer","zipper","meds","palette","blaze","wreck","threatens","strengthened","sammy","briefings","siblings","wakefield","adversely","devastating","pitcairn","centro","pdb","arabs","bild","onboard","robbery","eine","nucleic","telecoms","jasmine","crochet","brock","crowds","hoops","hehe","macon","celeron","lynne","invariant","stamped","challenger","increment","redistributed","ju","uptake","newsweek","geared","ideals","chloe","ape","svc","gee","apologies","prada","tycoon","malignant","maxtor","plone","dcp","dismiss","preceded","lawful","stag","crosby","biochem","pte","rash","ors","gateways","compactflash","collapsed","antibiotic","horns","vanderbilt","cps","diversion","overweight","fantasies","metasearch","taliban","maureen","trekking","coordinators","beginnings","reversal","digi","lex","shoreline","presses","ordination","westin","oxfordshire","yves","tandem","middleware","mips","boil","deliberate","gagged","roundtable","surprises","abe","roc","dementia","barley","potent","vo","amusing","mastering","levine","nerves","ripencc","shoppy","filesystem","retains","pow","docking","guidebook","atreyu","kylie","pilates","chimney","backstreet","packers","localized","naomi","proverbs","lic","risky","mistaken","carving","miracles","docume","xy","clair","fte","slipped","realism","stl","crete","fractions","yd","archiving","disconnect","bloodhound","multilingual","sherry","desperately","gsa","indies","tulip","madame","remedial","vain","bert","immunization","dalton","bologna","departing","ciara","maze","cumming","barefoot","remuneration","bohemian","interviewing","categorized","imposing","damon","tivoli","cmos","transmissions","receivable","rode","amen","marching","ronnie","evacuation","owing","warp","implant","playlists","thematic","brentwood","catholics","imo","correctional","faculties","katz","denies","jojo","buffers","talkback","servings","reinforce","kobe","inception","draper","baylor","otc","bowman","frustrating","subversion","ssa","zeta","benny","spires","barney","dinnerware","sclerosis","homosexuality","declares","emotionally","masonry","carbohydrate","medicinal","estrogen","odbc","ipods","accrued","temples","realizing","annum","openbsd","cemeteries","indoors","telescopes","magellan","champs","federated","averaging","salads","addicted","shui","flashlight","disappointing","rockford","eighty","staging","unlocked","scarce","statistic","roche","ropes","torino","spiders","obedience","plague","diluted","canine","gladly","schizophrenia","brewery","lineage","mehr","brew","vaughan","kern","julius","coup","cannes","morse","dominance","predators","piston","itu","cords","mpi","revisited","cass","sealing","topped","adhesives","rag","despair","inventories","fore","uf","brokeback","absorb","injected","alps","commodore","dumping","enlisted","prophets","ow","econ","footjob","warez","supernatural","overlooked","magenta","tagging","ditch","feared","prelude","rowe","slick","overly","limestone","triggers","commentaries","constructs","impedance","dragonfly","manpower","underoath","lec","chunk","reels","lob","slept","gregg","refundable","hbo","billboard","drafted","chalet","huang","sportsbook","layered","hopper","sus","neurological","subs","specialization","abstraction","ludwig","watchdog","scandinavian","starbucks","ibook","viability","kh","detained","luncheon","filler","smiley","zenith","genomics","yi","yum","browns","researched","waits","tenor","copiers","ovarian","softly","plenary","scrub","airplanes","wilkinson","limb","intestinal","cello","poe","wlan","refusing","suffers","sweepstakes","occupy","antigens","gan","midtown","bethlehem","stabilization","caves","authoritative","celestial","immense","audrey","merlin","kinetics","cocos","aiming","seizure","stuttgart","diplomacy","differing","impacted","foreigners","limp","capitalist","rumsfeld","mute","beanie","prescott","protestant","metre","tricky","ordinances","thurs","spaced","koch","freq","topaz","ans","segmentation","imaginary","albion","soaps","courthouse","sutherland","entrepreneurial","dar","dart","lebanese","psycho","maharashtra","ricoh","wrought","robe","nrc","theresa","heidelberg","multitude","tutors","ezra","housekeeping","captive","kettle","visitation","chr","gibbs","baggage","chavez","dusty","patty","serena","asst","satire","overload","tortured","pioneers","vikings","crate","kanye","bootstrap","wtf","episcopal","humane","scm","moonlight","mast","travelocity","unfinished","fno","goth","cared","affection","sworn","twink","bowen","vicious","educating","nortel","kin","koh","affiliations","cozy","pussycat","appropriated","escherichia","mallorca","mackenzie","reversible","spd","oj","slippers","unclassified","earthquakes","bookshelf","hayward","wandering","comb","liquids","htdocs","beech","vineyards","amer","zur","frogs","fps","consequential","initialization","unreasonable","expat","osborne","raider","farmington","timers","stimulus","economists","miners","agnes","constituency","rocker","acknowledges","alas","enrolment","glibc","sawyer","maori","lawmakers","tense","predicting","filipino","cooled","prudential","basel","migrant","devotion","larson","photosmart","invoke","arte","leaning","centrally","acl","luv","paddle","watkins","oxley","anterior","dealership","chop","eyewear","rooted","onyx","benches","illumination","freedoms","bakersfield","foolish","finale","weaker","foley","fir","stirling","moran","decal","compose","nausea","comfortably","hoop","addictive","clarinet","temps","fiona","clearer","vn","floods","gigabyte","fritz","mover","dbz","modeled","erica","malaga","rainforest","federally","sustaining","macos","repaired","diocese","francois","obituary","multinational","painters","thistle","pornstars","tem","sleepy","nope","footnotes","evo","rupert","shrine","aspirin","purified","striving","dire","attendant","gull","jour","mir","spoilers","northumberland","machining","malibu","memoir","betsy","gatwick","shaun","redundancy","meredith","fauna","cliffs","hayden","emo","roadside","smells","dispose","detox","waking","feathers","skateboard","reflex","falcons","automate","drosophila","branson","spurs","sion","ortho","crashed","appraisals","travelled","urgency","flashes","lakewood","gould","brit","drupal","prac","eliza","carers","kramer","graduating","rims","harmonic","usaid","darts","idc","shin","intriguing","keypad","flaw","richland","tails","emulator","microbial","discarded","bibles","hangs","adc","caregivers","joanna","quark","zyban","synonyms","electronica","stranded","mitochondrial","horton","dolce","hercules","pane","browning","angular","veins","folds","grinder","angie","sneak","octet","wj","incorrectly","avoidance","cre","dinosaurs","sauces","conquer","mccoy","probabilities","vibe","immortal","mariners","snapshots","ubc","endeavor","creole","mateo","meth","trendy","teas","settling","inpatient","filming","badger","mohammed","saturdays","partisan","fread","backend","pri","gratitude","impress","willy","anon","eminent","ribs","communicated","exceptionally","quilts","cartier","ageing","splits","subscribing","companions","cheques","containment","keynes","protections","edith","aliases","maximizing","screwed","handsfree","tomcat","magna","walmart","sectional","interestingly","fashionable","polly","tidal","jules","ballots","hog","ernie","testify","poole","boycott","elem","vitality","clerks","crust","bothered","traverse","vengeance","organisers","dolly","pissed","garrison","nite","sal","barb","mckenzie","lenox","huns","miner","fashions","darussalam","genital","mcse","barr","analogy","insomnia","constituent","aura","cecil","sponge","cajun","csu","algebraic","sect","astm","diner","anticipation","enduring","scarborough","kristen","regis","fsa","winters","nous","explosives","mound","xiv","backgammon","sgd","ox","chromatography","overdose","nad","gallagher","snatch","mueller","mole","obs","owed","ethan","cao","ladyboys","orgasms","plantronics","ftd","kissed","buff","freezers","butcher","psalms","rum","ibiza","reese","chefs","engraving","digimon","constituted","gastrointestinal","hamlet","inspiron","pagerank","asm","smb","contrib","clad","excursion","blu","matlab","inverness","orb","grange","netware","bse","megapixels","resigned","retriever","fled","svalbard","enriched","harrington","brandy","swings","pixar","scion","elle","reptiles","dhtml","vortex","swallowing","winme","purses","bodily","func","xiii","awe","gamespy","beaumont","standalone","australasia","mandy","hoods","antitrust","equine","bros","fireplaces","proto","jared","requisite","retrospective","emphasizes","lizard","hawthorne","tehran","bouquets","dal","wears","anesthesia","shropshire","baja","filemaker","regal","safeguards","cabbage","cub","libtool","wrongful","spectator","arrests","circumstance","signage","numbering","psy","encode","admins","moc","dau","alvin","accolades","raton","sliced","reproductions","stefani","infertility","byrd","sidewalk","prob","breaker","curly","servlet","alberto","collage","asserted","aces","depeche","benchmarking","jealous","refinement","durban","learnt","xxl","hound","squirrel","teleflora","concealed","bankruptcies","gauges","blueprint","mccain","spiderman","bridging","wharf","rhythms","departures","flick","datum","shotgun","stimulated","chickens","canceled","langley","briggs","cheyenne","empowering","lug","ymca","surveyor","facilitator","bos","macworld","wwf","maize","galveston","extinction","unaware","rockville","banff","discretionary","smc","ry","lq","psalm","serv","ipo","tek","scented","ipc","timestamp","musica","bib","gowns","stevie","spying","nicholson","rivera","dermatology","lied","ek","sandbox","bloc","mdt","pinkworld","cambridgeshire","premiership","luton","recurrent","talbot","conftest","leaks","tam","recursive","swell","obstacle","ville","registerregister","fluorescence","kosher","mantle","additives","chico","driveway","irony","gesture","fairbanks","parfum","marketed","armies","hy","hugs","greenfield","santos","owls","mandrake","cutters","camper","acquires","cpr","ceased","merging","plaques","breadth","mammoth","liquidity","convictions","lasik","intentional","galactic","sophia","merchandising","prohibits","ombudsman","innings","registrant","reorganization","pronunciation","firefighters","placements","ih","concession","measurable","elec","ami","parcels","pastry","manners","levin","academia","amiga","phosphorus","viper","descriptor","hid","volcanic","gypsy","thieves","preaching","pimp","repeal","gimp","uncovered","hemp","eileen","proficient","pelican","cyclic","swimsuit","apocalypse","morphology","versace","printprinter","cousins","discharges","giorgio","condom","admire","westerns","nk","dodgers","litre","poured","usefulness","unsolicited","binds","unveiled","correlations","burt","titus","textual","suffix","handsets","installment","gandhi","spindle","heavens","inks","wink","diarrhea","seahawks","mister","rounding","inorganic","flare","scholastic","wight","mondays","withholding","insertions","itk","kms","couture","foliage","nod","ocr","ativan","fife","generals","crank","goats","autographs","summarize","stub","fundamentally","creamy","exposition","savesave","rains","buckley","middleton","laminated","organise","citrix","tort","brace","backups","novelties","turismo","gigantic","abdul","sheldon","ryder","animalsex","mayhem","washers","grep","xeon","polymerase","optimisation","octave","struts","easyshare","cvsroot","ud","suppress","harding","dams","deserved","violates","joplin","dialup","nx","thn","rutherford","afro","separates","proofs","precedent","biosynthesis","prosecutors","confirming","garth","nolan","alloys","mach","getaways","facilitated","miquelon","paolo","metaphor","bridget","wonderland","infusion","jessie","organising","zine","conn","truman","argus","jin","mango","spur","jubilee","landmarks","polite","sith","thigh","asynchronous","paving","cyclone","perennial","carla","jacqueline","seventeen","messageslog","meats","clearinghouse","wie","dwi","bulldog","cleavage","analysed","uma","gradual","brethren","facilitates","embodiment","specialised","ramones","everquest","violating","recruited","bernstein","skis","calc","marketers","toilette","trailing","pact","itc","lipstick","honourable","lulu","windy","brennan","kpx","punished","saturation","stamford","alamo","chronology","mastery","thermometer","cranberry","kan","downhill","vita","comcast","hyderabad","steer","nesting","vogue","aired","attn","spaghetti","outward","whisper","ipswich","tues","boogie","abramoff","ean","fla","compromised","utilizes","confession","deprived","benedict","lesbos","vodka","molding","zaire","fasteners","bricks","communism","leopard","sakai","lk","flowering","wig","jingle","bounty","arcadia","fishes","ringing","knobs","taurus","rajasthan","whiskey","absurd","committing","tolerant","stoves","inlog","enactment","laminate","earring","aggregator","datatype","embryo","postnuke","ska","nora","salts","marietta","ergonomic","furious","dma","iteration","vida","ceilings","dispenser","respecting","sme","approving","kp","unsafe","refills","ibis","yyyy","separating","soups","residing","unidentified","atl","richie","markings","ims","moist","tractors","trina","drained","vx","spp","coed","audiobooks","mule","cummings","sheikh","gk","hernandez","kiwi","ohm","cessation","truste","append","motive","pests","acreage","seasoned","sunflower","duel","mfc","fingerprint","bernardino","stocked","sorority","bethel","entre","audition","mca","plano","nmr","sunderland","doris","motives","reinforcement","dwight","lortab","leveraging","psychotherapy","provost","mso","guessing","htm","stokes","lakers","ats","saxophone","cocktails","tal","mead","harlem","throttle","steroid","gong","ber","communicator","horticulture","dhs","resets","util","sympathetic","fridays","ordinator","bono","isolate","unconscious","bays","acronym","veritas","faulty","affidavit","breathtaking","streamline","crowne","messiah","brunch","infamous","pundit","pleasing","seizures","appealed","figurine","surveyors","mutants","cyberspace","tenacious","expiry","exif","waterfall","sensual","persecution","goldman","petit","burgess","msu","inning","gaze","fries","chlorine","freshly","initialize","tlc","saxon","cabo","rye","sybase","isabella","foundry","toxicology","mpls","monies","bodybuilding","fta","assassination","nostalgia","remarkably","acetate","pointe","stall","pls","deere","bmx","saratoga","entirety","destined","marcel","terminator","lad","hulk","badminton","cyan","ora","cory","bal","flores","olivier","portage","stacey","serif","dwellings","informing","yellowstone","portability","characterize","ricardo","yourselves","fsb","yearbook","rotterdam","lubricants","cns","hv","alameda","aerosol","mlm","clemson","hostage","cracker","anglican","monks","compliment","camino","storey","scotch","sermons","goin","philly","remembers","coolers","multilateral","freddie","contention","costello","audited","juliet","adjunct","guernsey","galore","aloha","dehydrogenase","bangor","persia","aq","gx","axes","postfix","stirring","fj","altavista","wil","haze","pits","exponential","utter","shi","bottled","ants","gev","gastric","secretarial","influencing","rents","christy","theirs","mattresses","todays","donovan","lax","toaster","cater","colts","omb","rehearsal","strauss","reputable","wei","bac","tuck","rei","slab","lure","kart","ren","cpl","sbs","archbishop","putin","questionnaires","ling","incompatible","emblem","profileprofile","roadway","overlapping","serials","walters","dunes","equivalence","murders","vaughn","aviv","miserable","unsuccessful","condominiums","decorate","appleton","bottoms","revocation","vomiting","chesterfield","exposing","pea","tubs","simulate","schematic","liposuction","medina","swf","apoptosis","thankful","pneumatic","alaskan","friedrich","sniper","vertices","elephants","pinch","additive","professionalism","libertarian","rus","flynn","washable","normalized","uninstall","scopes","fundraiser","braces","troll","calhoun","teamwork","deficient","auditions","refrigerators","redirected","annotations","middletown","filth","moderation","widgets","worrying","ontology","timberland","mags","outrageous","kraft","videogames","concluding","vallarta","blackboard","chopper","nitrate","pinball","pharmacists","skates","surcharge","tbd","comstock","hers","grin","ipb","latvian","asu","footprint","installs","malware","tunnels","crises","trillion","tsn","comforter","cashmere","heavier","nguyen","meteorological","spit","labelled","darker","salomon","horsepower","globes","algae","sarbanes","alcoholism","dissent","bdd","csc","maximal","daly","prenatal","documenting","scooby","choral","unrestricted","happenings","moby","leicestershire","neu","contempt","socialism","hem","leds","mcbride","edible","anarchy","arden","clicked","ineffective","scorecard","gln","beirut","drawers","byrne","conditioners","acme","leakage","culturally","ilug","shady","chemist","evenly","janitorial","reclamation","rove","propane","appendices","collagen","lionel","praised","rhymes","blizzard","erect","gj","nigerian","refining","concessions","ect","commandments","malone","confront","sto","vests","lydia","coyote","makeover","breeder","electrode","esc","dragonball","chow","stp","cookbooks","pollen","drunken","mot","avis","valet","spoiler","cheng","ari","avr","lamborghini","polarized","shrubs","watering","baroque","ppt","barrow","eliot","jung","jihad","transporting","sharepoint","rifles","cts","abit","posterior","aria","elgin","excise","poetic","abnormalities","mortar","qtr","blamed","rae","recommending","inmate","dirk","posture","thereon","valleys","declaring","blogshares","motorsport","septic","commencing","armada","wrench","thanked","citroen","arranging","thrilled","gz","bas","predicts","amelia","palmone","jonah","expedited","discomfort","curricula","scar","indictment","apology","wmd","pms","raped","collars","configurable","andover","denon","sloan","pudding","flawed","cfs","checkpoint","rosenberg","ffi","plato","examiners","salzburg","iriver","rot","callaway","tcm","possesses","dorm","squared","needless","pies","lakeside","marquette","palma","barnett","interconnection","gilmore","prc","ther","heterogeneous","taxis","hates","aspirations","gamefaqs","fences","excavation","cookers","luckily","ultraviolet","rutland","lighted","pneumonia","monastery","afc","erected","expresses","haitian","dialing","migrate","unicef","carton","lorraine","councillors","identifiers","hague","mentors","transforms","ammonia","steiner","licensure","roxy","outlaw","tammy","saws","bovine","tz","dislike","systematically","ogden","interruption","demi","imminent","madam","tights","compelled","criticized","hypertext","dcs","soybean","electra","affirmed","posix","communal","landlords","brewers","emu","libby","seite","dynamite","tease","motley","mci","aroma","pierced","translates","mais","retractable","cognition","quickbooks","cain","townhouse","verona","stormwater","syn","sgi","delegated","coco","chatting","punish","fishermen","pipelines","conforming","causal","rudy","stringent","rowan","tia","assigning","dwell","hacked","inaugural","awkward","congrats","msds","weaving","metropolis","arafat","srl","psychologists","diligence","stair","splitter","dine","wai","standardization","enforcing","lakeland","thiscategory","classy","struggled","lookout","arterial","injustice","mystical","acxiom","triathlon","ironing","kbytes","thx","commanded","woodlands","guardians","manifesto","slap","jaws","textured","finn","doppler","pedestal","entropy","widening","snooker","unleashed","underwood","saline","sonny","longevity","paw","lux","isabel","nairobi","sterile","importer","isl","orioles","botany","dissolution","rotor","pauline","quart","theres","bison","suppressed","allegro","materially","cit","amor","xvi","fungi","phyllis","ttl","dreamy","bengal","backstage","scrolls","awakening","qq","fairies","prescribe","lubbock","greed","nominate","sparkle","autograph","suvs","bmp","migrating","gasket","refrain","lastly","overcoming","wander","kona","relieved","firearm","dss","luc","elena","bam","closures","participatory","intermittent","ante","micron","budgetary","pcos","vols","revolving","ssk","bundled","pantie","bombers","covert","crater","leah","favored","bred","spongebob","fractional","markus","ideological","fostering","wellbutrin","rheumatoid","thence","birthplace","bleed","reverend","transmitting","swindon","cabernet","serie","sek","neptune","dsm","caucasian","understandable","shea","goblet","doctorate","binaries","inventions","dea","slovenian","practicable","showdown","simone","fronts","ancestor","russians","spc","potentials","incur","tempe","hklm","cores","borrowers","osx","canonical","nodded","confronted","believer","bouvet","multifunction","australians","nifty","declines","unveils","peacock","utmost","skeletal","dems","oahu","yates","leroy","rollover","infos","helpers","lds","elapsed","thanx","anthrax","academies","tout","shockwave","gre","imitation","harvested","dab","hopeful","furnishing","negatively","westlife","residences","spinach","bpm","liquidation","predecessor","tamiflu","cheeks","hare","beasts","touchdown","planar","philanthropy","adequacy","iomega","xa","fetisch","peanuts","discovers","eastman","franchising","coppermine","discard","cavalry","ged","breakers","quorum","forwards","ecard","prevalent","plat","exploits","ue","kn","dukes","offended","trimmed","py","ferries","worcestershire","faqfaq","bonn","muller","prostitution","mosque","fudge","extractor","horseback","vested","terribly","earnest","usergroupsusergroups","svenska","pcg","myocardial","homme","clancy","everytime","callback","tory","encompasses","rossi","sander","oldham","gonzales","conductivity","vor","confederate","presumed","annette","climax","blending","atc","weave","vicki","postponed","danville","philosophers","speeding","creditor","exits","pardon","sedona","oder","skateboarding","lexisnexis","abby","deepthroat","outback","teller","mandates","siena","reiki","biopsy","peptides","veil","peck","custodian","dante","lange","quarry","seneca","oceanic","tres","helm","burbank","festive","rosen","awakenings","pim","alla","preserves","sediments","appraiser","smp","ingram","gaussian","hustler","jess","tensions","secretion","linkages","separator","insult","scraps","waived","cured","schultz","buggy","adr","concordia","recon","kennel","drilled","fileplanet","souvenirs","royals","prescribing","slack","globalisation","borland","pastel","gin","nottinghamshire","differentiate","strollers","jays","uninsured","picasso","pilgrim","vines","susceptibility","ambiguous","mcgill","disputed","scouting","royale","instinct","gorge","righteousness","carrot","discriminatory","opaque","headquartered","bullying","saul","flaming","travelodge","empower","apis","marian","liens","caterpillar","hurley","remington","pedals","chew","teak","benefited","prevail","bitmap","migraine","musik","sli","undermine","enum","omission","boyle","lamar","mio","diminished","jonas","aes","locke","cages","methane","pager","snp","jolla","aclu","capitals","correctness","westchester","implication","pap","banjo","shaker","natives","tive","nimh","quilting","campgrounds","adm","stout","rewarded","densities","isd","athena","deepest","matthias","tional","duane","sane","turnaround","climbed","corrupted","relays","navigational","stargate","hanna","husbands","saskatoon","cen","fading","colchester","minh","fingertips","sba","rockwell","persuade","vl","pepsi","rea","roaming","oversized","snr","sibling","ecs","determinations","burberry","weighed","ashamed","concierge","nrs","gorilla","gatherings","endure","cfa","inhibit","nom","pps","cheltenham","screenplay","unabridged","dickens","ntp","endpoint","juniper","repetition","labelling","siberian","synchronous","heartland","preparatory","cafeteria","outfitters","fielding","dune","hee","adler","opp","homelessness","yosemite","cursed","opengl","efficiencies","blowout","youths","tickboxes","migrants","massey","tumble","oversee","thresholds","stare","unlocking","missy","isnt","waveform","deficits","meade","contradiction","flair","helium","applegate","wonderfully","whitewater","tableware","bernie","dug","workgroup","congenital","trojans","insanity","clement","embraced","cli","finely","authenticated","reformed","tolerate","robotic","mana","lest","adhesion","tic","mississauga","dialysis","filmed","staten","carole","noticeable","cette","aesthetics","schwarzenegger","smoker","benign","hypotheses","afforded","aisle","dunno","blur","evidently","summarizes","limbs","unforgettable","punt","sludge","crypto","christensen","tanned","altering","bunker","multiplication","paved","heavyweight","lps","fabricated","zach","pdp","pasture","phantomnode","richest","cruelty","comptroller","scalability","creatine","mormon","embl","minimizing","scots","genuinely","gpo","neighbouring","plugged","tyson","souvenir","dq","mifflin","relativity","mojo","econo","cucumber","occurrences","shapiro","marshal","rituals","anders","seize","decisive","spawn","pq","blanks","ub","dungeons","epoxy","watercolor","uncensored","sailors","stony","fayette","trainees","tori","shelving","effluent","infousa","annals","storytelling","sadness","periodical","polarization","moe","dime","losers","bombings","punta","flavour","smes","ionamin","fuckin","crypt","charlottesville","accomplishment","xu","onwards","bogus","carp","aniston","prompts","witches","barred","skinner","equities","dusk","nouveau","customary","vertically","crashing","cautious","possessions","feeders","urging","jboss","passions","faded","mobil","scrolling","counterpart","utensils","secretly","tying","lent","diode","kaufman","magician","indulgence","aloe","johan","buckinghamshire","melted","lund","medford","fam","nel","extremes","puff","underlined","whores","galileo","bloomfield","obsessed","flavored","gemstones","bmi","viewpoints","groceries","motto","exim","singled","alton","appalachian","staple","dealings","phillies","pathetic","ramblings","janis","craftsman","irritation","rulers","centric","collisions","militia","optionally","eis","conservatory","nightclub","bananas","geophysical","fictional","adherence","golfing","defended","rubin","handlers","grille","elisabeth","claw","pushes","alain","flagship","kittens","topeka","openoffice","illegally","bugzilla","deter","tyre","furry","cubes","transcribed","bouncing","wand","linus","taco","mcsg","humboldt","scarves","cavalier","ish","rinse","outfits","mla","charlton","repertoire","respectfully","emeritus","ulster","macroeconomic","tides","chu","weld","venom","gundam","adaptec","writ","patagonia","dispensing","tailed","puppets","voyer","tapping","hostname","excl","bx","arr","typo","immersion","explode","toulouse","escapes","berries","merchantability","happier","autodesk","mummy","jn","punjab","stacked","winged","brighter","cries","speciality","warranted","attacker","ruined","catcher","damp","sanity","ether","suction","haynes","crusade","siyabona","rumble","inverter","correcting","shattered","abi","heroic","motivate","retreats","mackay","formulate","bridgeport","assessor","fullerton","cpp","sheds","blockbuster","dz","amarillo","pixmania","pathfinder","anomalies","homogeneous","bonsai","windshield","humphrey","spheres","belonged","tomtom","spf","assigns","croydon","sofas","croix","cushions","fern","convection","jdbc","defenders","debugger","boing","odessa","lore","ancillary","pointless","whipped","vox","alibris","dinners","rosie","factoring","genealogical","gyms","inhalation","terre","selfish","eventual","faucet","nach","mitigate","bitpipe","jamestown","arguably","techs","electives","walkman","midget","elisa","shelton","quan","boiled","commissioning","neville","experimentation","saltwater","natasha","cpi","endeavour","roswell","haute","herring","nis","unfamiliar","wacky","expectancy","deterioration","sgml","proclaimed","arid","anemia","biting","coincidence","idiots","mona","reits","muddy","nuevo","savanna","crn","hitchcock","cid","travestis","neighbour","mmf","raspberry","cancellations","paging","coe","nudists","illusions","fac","spikes","asean","airsoft","bontril","enumeration","proliant","keeling","zh","accesses","suche","permissible","yielded","nuisance","jive","siam","latent","marcia","drowning","bullshit","casper","spun","shalt","libstdc","ric","loch","commanding","sparrow","poorest","hector","xpress","datasets","webdesign","nicotine","comeback","brotherhood","gannett","milling","sinking","sulphur","curricular","downtime","takeover","wicker","lolitas","balm","thessalonians","figs","upto","browne","nephew","confess","joaquin","chit","chaotic","alexandre","lays","principally","visor","mundo","transistor","jarvis","drip","traced","outright","melodies","spotting","myriad","stains","sandal","rubbing","naive","wien","skeptical","wagering","remembrance","detects","everest","disregard","hanger","outkast","dragged","pitbull","foreman","rtf","allegiance","fairview","hires","conduit","alienware","dependable","mainframe","echoes","indo","compilers","ladders","prudent","glowing","guinness","heartbeat","blazer","alchemy","linden","timezone","merck","sven","tanya","geographically","bmc","alternating","tristan","audible","folio","eia","presiding","mans","colleen","bbbonline","participates","waterways","syndicated","lexicon","aff","fractures","apprenticeship","childbirth","dumped","integers","zirconia","barre","shortages","plumbers","rama","johannes","fiery","convex","jfk","raf","richer","igor","hama","mop","urn","soleil","patton","pei","surfer","diapers","eas","waco","physiol","connor","adp","northamptonshire","biscuits","disclaims","sich","outbound","breakout","restless","unanswered","paired","fakes","stderr","kev","fomit","vaults","injections","ahmad","remortgage","yogurt","complies","tossed","caucus","workaround","cooke","polytechnic","pillars","katy","zoe","uber","overwhelmed","salute","shoppe","parody","berlios","csr","penthouse","compensated","synthase","lacked","circulated","soo","pistons","emule","maltese","sauvignon","acorn","bosses","pint","ascension","bayer","carrera","ply","mornings","dvb","cation","mentioning","scientology","cdma","flagstaff","maxi","pretoria","thrive","msm","rac","feminism","rightly","paragon","basal","topps","webinar","dewalt","turnout","bruins","persist","wilde","indispensable","clamps","illicit","firefly","liar","tabletop","pledged","monoclonal","pictorial","curling","ares","wholesaler","smoky","opus","typekey","aromatic","flirt","slang","emporium","princes","restricting","partnering","promoters","soothing","freshmen","mage","departed","sqrt","aristotle","israelis","finch","inherently","cdp","krishna","forefront","headlights","monophonic","largo","proquest","amazingly","plural","dominic","sergio","swapping","skipped","hereinafter","nur","extracting","analogous","mev","hebrews","particulate","tally","unpleasant","uno","tempted","bedfordshire","blindness","creep","staining","rockport","nist","shaded","cot","plaster","novo","negotiable","subcategories","hearted","quarterback","obstruction","agility","complying","sudbury","otis","overture","newcomers","hectares","upscale","scrabble","noteworthy","agile","sdn","mta","sacks","docbook","kiosk","ionic","stray","runaway","slowing","firstgov","hoodie","hoodia","payout","clinically","watchers","supplemented","poppy","monmouth","metacritic","obligated","frenzy","decoding","jargon","kangaroo","sleeper","elemental","presenters","teal","unnamed","epstein","doncaster","particulars","jerking","weblogic","ity","bungalow","covington","bazaar","esd","interconnect","predicate","recurrence","chinatown","mindless","purifier","recruits","sharper","kz","tablespoons","greedy","rodgers","gloryhole","supervise","termed","frauen","suppl","stamping","coolest","reilly","hotjobs","downing","gnd","libc","basque","societal","astros","ire","halogen","pegasus","silhouette","wyndham","osu","tuesdays","dorado","daring","realms","maestro","turin","gus","utp","superpages","forte","coaxial","tipping","jpy","holster","fiddle","crunch","leipzig","liam","sesso","bard","kellogg","arabidopsis","reap","argv","hanoi","ccm","faucets","ballistic","exemplary","payouts","rockin","caliber","apostle","playful","supermarkets","bmg","icelandic","multiplied","enchanted","belgrade","styled","nacional","commanders","csv","telstra","thor","waive","contraception","bethany","polaroid","vance","soprano","polishing","marquis","underage","cardio","wen","translating","frontiers","timeshares","atk","qi","logger","adjoining","greet","acclaim","kool","oki","birding","hardship","detainees","hast","indi","lymph","barrie","pollutant","closeouts","miriam","cavaliers","rollers","carleton","pumped","tolkien","differentiated","sonia","undp","verifying","jbl","almighty","weekday","homecoming","increments","kurdish","vel","intuition","revoked","openness","chromium","circulating","bryce","ilo","latch","mccormick","verbs","drank","pcm","confrontation","shreveport","grower","frederic","darlington","slippery","unpredictable","galerie","dtd","capacitor","outpost","burnett","hilfiger","mda","litres","moroccan","seville","mira","nightwish","chatter","hess","wheaton","santo","lettuce","raging","tidy","motorized","jong","subgroup","oppression","chevelle","vets","bows","yielding","assays","torso","occult","expeditions","nok","hooker","ramon","longhorn","lorenzo","beau","backdrop","subordinate","lilies","aerobic","articulate","vgroup","ecstasy","sweetheart","fulfil","calcutta","thursdays","dansk","tenerife","hobbs","mayen","mediator","oldmedline","dunlop","caa","tad","modernization","xe","cultivated","rang","disconnected","consulate","fourier","businessman","watersports","lucent","wilkes","commuter","orthopedic","disagreement","hhs","strands","tyrosine","sicily","compost","shenzhen","adjourned","familiarity","initiating","erroneous","grabs","erickson","marlin","pulses","theses","stuffing","casserole","canoeing","cca","jeux","wilton","ophthalmology","flooded","geile","clubhouse","reverted","crackers","greyhound","corsair","ironic","licensees","wards","unsupported","evaluates","hinge","svg","ultima","cockpit","protesters","fernandez","venetian","mvc","sleazydream","patti","mz","sew","carrots","faire","laps","memorials","sennheiser","resumed","sheehan","conversely","emory","stunt","maven","excuses","commute","staged","vitae","transgender","hustle","stimuli","customizing","subroutine","upwards","witty","pong","transcend","loosely","anchors","hun","hertz","atheist","capped","oro","myr","bridgewater","firefighter","liking","preacher","propulsion","complied","intangible","westfield","compassionate","catastrophic","fuckers","blower","substitutes","tata","flown","frau","dubbed","silky","giclee","groovy","vows","reusable","macy","actuarial","distorted","nathaniel","attracts","bern","qualifies","grizzly","helpline","micah","erectile","timeliness","obstetrics","chaired","agri","repay","hurting","homicide","prognosis","colombian","pandemic","await","mpc","fob","sparse","corridors","sont","mcdowell","fossils","victories","dimage","chemically","fetus","determinants","compliments","durango","cider","noncommercial","opteron","crooked","gangs","segregation","superannuation","nemo","ifs","overcast","inverted","lenny","achieves","haas","wimbledon","documentaries","mpa","rao","remake","arp","braille","forehead","physiopathology","skye","seperate","econpapers","arxiv","pax","kalamazoo","taj","percy","scratches","conan","lilac","sinus","maverick","intellect","charmed","denny","harman","hears","wilhelm","nationalism","pervasive","auch","enfield","anabolic","nie","allegra","lexar","clears","videotape","educ","knowingly","pivot","amplification","larsen","huron","snippets","undergraduates","conserv","digestion","dustin","wsop","mixtures","composites","wolverhampton","soaring","dragging","virtues","banning","flushing","deprivation","cpt","delights","gauteng","foreword","glide","transverse","ftc","watertown","pathogens","engagements","mft","withstand","uefa","newbury","authorizes","blooms","soar","jacking","radiohead","uniformly","ooh","subsections","todos","definately","bod","piedmont","yin","tiki","empowered","homepages","asi","lena","outlying","slogan","subdivisions","handouts","deducted","ezekiel","totaling","elijah","cpm","marvelous","bop","asnblock","compton","stretches","vigorous","biloxi","flee","biscuit","creme","submits","woes","waltz","menace","emerges","classify","paige","downstairs","statesman","indymedia","clapton","cheerful","blush","beyonce","smf","leaflet","monde","weymouth","nabble","spherical","intracellular","infoworld","favourable","informs","boyz","dramas","cher","waltham","geisha","billiard","aut","dblp","briefcase","malay","unseen","mcmahon","optimism","cq","silica","kara","mcgregor","modal","marlboro","grafton","unusually","phishing","addendum","widest","foia","impotence","medley","cadet","redskins","kirsten","temper","yorker","memberlistmemberlist","gam","intravenous","ashcroft","asserts","loren","stew","newsfeed","hereafter","carbs","retiring","smashing","yakima","accumulate","realtones","xtc","vdata","interpro","tahiti","engadget","tracey","wac","mariner","collier","hush","darfur","fragmentation","behavioural","kiev","paranormal","whispered","generosity","vibrating","glossaries","sonyericsson","lama","artisan","akin","raphael","dex","lola","embarrassing","emoticons","carbohydrates","aqueous","pembroke","hms","norwood","appetizers","stockholders","webmin","lillian","stylesheet","goldstein","splinter","ibn","wnba","preferable","englewood","juices","ironically","morale","morales","solder","trench","asf","persuasion","hottie","stripper","practise","pfc","adrenaline","mammalian","opted","lodged","revolt","meteorology","analyzes","renders","pioneering","pristine","francaise","ctx","shines","catalan","spreadsheets","regain","resize","auditory","applause","medically","tweak","mmm","trait","popped","busted","alicante","basins","farmhouse","pounding","picturesque","ottoman","graders","shrek","eater","universidad","tuners","utopia","slider","insists","cymru","fprintf","willard","irq","lettering","dads","marlborough","sdl","ebusiness","pouring","hays","cyrus","concentrating","soak","buckingham","courtroom","hides","goodwin","manure","savior","dade","secrecy","wesleyan","baht","duplicated","dreamed","relocating","fertile","hinges","plausible","creepy","synth","filthy","subchapter","ttf","narrator","optimizations","infocus","bellsouth","sweeney","augustus","aca","fpo","fahrenheit","hillside","standpoint","layup","laundering","nationalist","piazza","fre","denoted","nazis","cumfiesta","oneself","royalties","newbies","mds","piles","abbreviation","vaginas","blanco","critiques","stroll","anomaly","thighs","boa","expressive","infect","bezel","avatars","pers","twiztid","dotted","frontal","havoc","ubiquitous","arsenic","synonym","facilitation","ncr","xb","voc","yer","rts","doomed","applets","francs","ballad","pdfs","sling","contraction","cac","devised","teh","explorers","billie","undercover","substrates","evansville","joystick","knowledgebase","forrester","ravens","xoops","rican","underline","obscene","uptime","dooyoo","spammers","mes","hymn","continual","nuclei","gupta","tummy","axial","slowed","aladdin","tolerated","quay","aest","outing","instruct","wilcox","topographic","westport","overhaul","majordomo","peruvian","indemnity","lev","imaginative","weir","wednesdays","burgers","rai","remarked","portrayed","watchlist","clarendon","campers","phenotype","countrywide","ferris","julio","affirm","directx","spelled","epoch","mourning","resistor","phelps","aft","bhd","plaid","audubon","fable","rescued","commentsblog","snowmobile","exploded","publ","cpg","padres","scars","whisky","tes","uptown","susie","subparagraph","batter","weighting","reyes","rectal","vivian","nuggets","silently","pesos","shakes","dram","mckinney","impartial","hershey","embryos","punctuation","initials","spans","pallet","pistols","mara","garages","sds","tanner","avenues","urology","dun","aforementioned","rihanna","tackling","obese","compress","apostles","melvin","sober","collaborations","tread","legitimacy","zoology","steals","unwilling","lis","isolates","velcro","worksheets","avaya","srs","wigan","hua","abba","qd","orig","paddy","huskies","frey","iz","loyola","plunge","pearce","gartner","vos","sinister","xda","burr","arteries","strapon","chaser","formations","vantage","texans","diffuse","boredom","norma","astra","expasy","crosse","overdrive","mondo","ripley","phosphorylation","helpless","cfo","depletion","neonatal","qr","mclaren","wyatt","rowling","vhf","flatbed","spades","slug","visionary","coffin","otter","golfers","lira","navajo","earns","amplified","recess","dispersed","technics","shouted","damien","clippers","shilling","resemble","spirited","gv","carbonate","mimi","staa","discriminate","stared","recharge","crocodile","openid","sassy","demux","ratification","ribosomal","tdk","vases","filmmakers","transnational","advises","sind","coward","paralegal","spokesperson","fha","teamed","preset","inequalities","iptables","pocketpc","garde","nox","jams","pancreatic","tran","manicures","dyes","sca","tls","prweb","holloway","viz","turbulence","cdrw","yell","fins","plz","nadu","ritchie","underwriting","dresser","rulemaking","rake","valentino","ornamental","riches","resign","prolyte","millenium","collectable","stephan","aries","ramps","tackles","injunction","intervene","poised","dsa","barking","walden","josephine","dread","dag","catchment","targus","tactic","ess","partitioning","voicemail","acct","handwriting","shimano","serpent","lingere","tapped","articulated","pitched","parentheses","contextual","qwest","jira","cerevisiae","wisely","accustomed","bremen","steaks","dyson","playhouse","superficial","toxins","camaro","suns","josef","casts","bunk","cryptography","stab","sanction","dyer","effected","signalling","daycare","murakami","tubular","merriam","moi","ode","scorpio","attr","avoids","richter","emp","ultrasonic","evidenced","heinz","argos","dit","larvae","dyke","ashford","intergovernmental","cassidy","paranoid","kernels","mobilization","dino","xvid","dmoz","amt","ivtools","barron","wilkins","snorkeling","chilean","avs","suny","gifs","qualifier","manipulated","hannover","alleviate","fungal","ligand","seam","aust","peoplesoft","freelists","riddle","coastline","comedies","fainter","omit","respectful","flamingo","cabaret","deformation","orf","recession","pfizer","assembler","awaited","renovations","nozzle","externally","needy","genbank","broadcasters","employability","wheeled","booksellers","noodles","darn","diners","greeks","retardation","supervising","freeport","lyme","corning","prov","reich","dishnetwork","armored","amg","weary","solitary","claremont","moo","photographed","tweed","snowy","pianist","emmanuel","acapulco","surrounds","knocking","cosmopolitan","magistrate","everlasting","cpe","childs","pigment","faction","tous","bizkit","argentine","blogosphere","endocrine","scandinavia","minnie","resp","genie","carlsbad","ammo","bling","chars","linn","mcguire","utilisation","rulings","sst","handel","geophysics","microscopic","clarified","coherence","slater","broccoli","foreach","oakwood","sensations","orphan","conferred","mcgee","kissimmee","acp","disturbances","chandelier","linker","embryonic","tetris","carver","paterson","tds","delle","graceful","synchronized","intercept","hsbc","shellfish","shouts","ascertain","astoria","veto","trajectory","epsilon","exhaustive","annoyed","bureaucracy","knowles","astrophysics","paz","stalls","fined","bien","hansard","inward","reflector","greeted","lai","hartley","defenses","meaningless","authorisation","clam","vampires","relocate","nerd","francesco","hes","georg","dac","negligible","starch","melinda","godfather","apron","glazing","guts","ros","pragmatic","tyranny","provisioning","warehouses","mnt","regimen","axel","expandable","antony","hahn","maserati","fluffy","marianne","slender","hereford","bender","reliably","aides","forma","fas","sendo","absorbing","cherries","hasbro","gaelic","gomez","alec","corba","polski","distinguishing","multidisciplinary","ventricular","glazed","judd","dashed","petersen","libyan","dickson","distressed","bans","macquarie","shouting","pta","poy","mao","bullock","villagers","transferable","yummy","acknowledgments","ethiopian","momma","lehigh","mermaid","buds","concordance","greenberg","trish","sexes","wilder","sire","centred","confinement","islanders","ding","uncover","contested","coma","husky","conserve","bland","electrodes","svcd","cron","darth","abatement","cramer","yup","originator","ching","whipping","skipping","melanoma","thug","routed","rudolph","abigail","missionaries","yugoslav","householder","occ","cpan","plotting","yan","succeeding","bizjournalshire"]}');

/***/ },

/***/ 175
(module) {

"use strict";
module.exports = /*#__PURE__*/JSON.parse('{"alexis":["alaska"],"amanda":["amber"],"ashley":["assley"],"hannah":["honey"],"madison":["missi"],"about":["abat","abaut"],"actually":["actauly","actuali","actualy"],"anonymous":["anonymous","anonymus","anynomous","anynomous","anynomus"],"am":[{"synonym":"are"}],"are":[{"spelling":"is","weight":1},{"spelling":"are","weight":1}],"basically":["baesicly","basicaly","basicly"],"breast":["boob","tit"],"but":["butt"],"butt":["ass"],"college":["collage"],"could":["cudd"],"computer":["comptuer","cumputer","cumputr"],"development":["delevopment"],"doctor":["doc"],"dr":["doc"],"farther":["farther","further"],"favorite":["fav"],"female":[{"synonym":"woman"}],"fewer":["fewer","less"],"further":[{"synonym":"farther"}],"game":["gaem","gam","game"],"is":[{"synonym":"are"}],"know":["knw","konw","nkow"],"large":["big","ginormous","huge"],"less":[{"synonym":"fewer"}],"library":["libary"],"like":["like"],"love":["<3","luv","lve"],"next":["enxt","nex"],"ok":["oki","okee"],"okay":[{"synonym":"ok"}],"okey":[{"synonym":"ok"}],"photo":[{"synonym":"picture"}],"picture":["pic"],"probably":["probly","prolly"],"room":[{"spelling":"room","weight":10},{"spelling":"roo","weight":1}],"should":["should","shud"],"so":["so","soo","sooo"],"take":["taek","tak"],"than":["than","then"],"the":[{"spelling":"thi","weight":1},{"spelling":"dee","weight":1},{"spelling":"de","weight":1}],"then":[{"synonym":"than"}],"these":[{"spelling":"dese","weight":1},{"spelling":"deze","weight":1}],"thus":[{"synonym":"so"}],"university":[{"spelling":"uni","weight":1}],"very":[{"spelling":"all"}],"video":["vid"],"was":["were"],"were":["was"],"whatever":["whatevs"],"who":["hu"],"woman":[{"spelling":"bimbo","weight":1},{"spelling":"chick","weight":0.4},{"spelling":"girl","weight":1},{"spelling":"pussycat","weight":0.7},{"spelling":"pussygirl","weight":0.4},{"spelling":"fuckdoll","weight":0.4},{"spelling":"doll","weight":0.4}],"would":["wudd"],"you":[{"spelling":"ya","weight":1},{"spelling":"yah","weight":1},{"spelling":"u","weight":1}]}');

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			id: moduleId,
/******/ 			loaded: false,
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId].call(module.exports, module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Flag the module as loaded
/******/ 		module.loaded = true;
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/amd define */
/******/ 	(() => {
/******/ 		__webpack_require__.amdD = function () {
/******/ 			throw new Error('define cannot be used indirect');
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/amd options */
/******/ 	(() => {
/******/ 		__webpack_require__.amdO = {};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	(() => {
/******/ 		// getDefaultExport function for compatibility with non-harmony modules
/******/ 		__webpack_require__.n = (module) => {
/******/ 			var getter = module && module.__esModule ?
/******/ 				() => (module['default']) :
/******/ 				() => (module);
/******/ 			__webpack_require__.d(getter, { a: getter });
/******/ 			return getter;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/node module decorator */
/******/ 	(() => {
/******/ 		__webpack_require__.nmd = (module) => {
/******/ 			module.paths = [];
/******/ 			if (!module.children) module.children = [];
/******/ 			return module;
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be in strict mode.
(() => {
"use strict";

// EXTERNAL MODULE: ./src/data.js
var data = __webpack_require__(802);
// EXTERNAL MODULE: ./node_modules/pluralize/pluralize.js
var pluralize = __webpack_require__(127);
var pluralize_default = /*#__PURE__*/__webpack_require__.n(pluralize);
;// ./node_modules/compromise/builds/compromise.mjs
const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split("");var t=function(t){let r=(t=t||"_")+"-";for(let t=0;t<7;t++)r+=e[Math.floor(Math.random()*e.length)];return r};let r={"!":"¡","?":"¿Ɂ",'"':'“”"❝❞',"'":"‘‛❛❜","-":"—–",a:"ªÀÁÂÃÄÅàáâãäåĀāĂăĄąǍǎǞǟǠǡǺǻȀȁȂȃȦȧȺΆΑΔΛάαλАадѦѧӐӑӒӓƛɅæ",b:"ßþƀƁƂƃƄƅɃΒβϐϦБВЪЬвъьѢѣҌҍ",c:"¢©ÇçĆćĈĉĊċČčƆƇƈȻȼͻͼͽϲϹϽϾСсєҀҁҪҫ",d:"ÐĎďĐđƉƊȡƋƌǷ",e:"ÈÉÊËèéêëĒēĔĕĖėĘęĚěƎƏƐǝȄȅȆȇȨȩɆɇΈΕΞΣέεξϱϵ϶ЀЁЕЭеѐёҼҽҾҿӖӗӘәӚӛӬӭ",f:"ƑƒϜϝӺӻҒғſ",g:"ĜĝĞğĠġĢģƓǤǥǦǧǴǵ",h:"ĤĥĦħƕǶȞȟΉΗЂЊЋНнђћҢңҤҥҺһӉӊ",I:"ÌÍÎÏ",i:"ìíîïĨĩĪīĬĭĮįİıƖƗȈȉȊȋΊΐΪίιϊІЇії",j:"ĴĵǰȷɈɉϳЈј",k:"ĶķĸƘƙǨǩΚκЌЖКжкќҚқҜҝҞҟҠҡ",l:"ĹĺĻļĽľĿŀŁłƚƪǀǏǐȴȽΙӀӏ",m:"ΜϺϻМмӍӎ",n:"ÑñŃńŅņŇňŉŊŋƝƞǸǹȠȵΝΠήηϞЍИЙЛПийлпѝҊҋӅӆӢӣӤӥπ",o:"ÒÓÔÕÖØðòóôõöøŌōŎŏŐőƟƠơǑǒǪǫǬǭǾǿȌȍȎȏȪȫȬȭȮȯȰȱΌΘΟθοσόϕϘϙϬϭϴОФоѲѳӦӧӨөӪӫ",p:"ƤƿΡρϷϸϼРрҎҏÞ",q:"Ɋɋ",r:"ŔŕŖŗŘřƦȐȑȒȓɌɍЃГЯгяѓҐґ",s:"ŚśŜŝŞşŠšƧƨȘșȿЅѕ",t:"ŢţŤťŦŧƫƬƭƮȚțȶȾΓΤτϮТт",u:"µÙÚÛÜùúûüŨũŪūŬŭŮůŰűŲųƯưƱƲǓǔǕǖǗǘǙǚǛǜȔȕȖȗɄΰμυϋύ",v:"νѴѵѶѷ",w:"ŴŵƜωώϖϢϣШЩшщѡѿ",x:"×ΧχϗϰХхҲҳӼӽӾӿ",y:"ÝýÿŶŷŸƳƴȲȳɎɏΎΥΫγψϒϓϔЎУучўѰѱҮүҰұӮӯӰӱӲӳ",z:"ŹźŻżŽžƩƵƶȤȥɀΖζ"},a={};Object.keys(r).forEach((function(e){r[e].split("").forEach((function(t){a[t]=e}))}));var n=e=>{let t=e.split("");return t.forEach((e,r)=>{a[e]&&(t[r]=a[e])}),t.join("")};const i=/([A-Z]\.)+[A-Z]?,?$/,o=/^[A-Z]\.,?$/,s=/[A-Z]{2,}('s|,)?$/,l=/([a-z]\.)+[a-z]\.?$/;var u=function(e){return!0===i.test(e)||(!0===l.test(e)||(!0===o.test(e)||!0===s.test(e)))};const c=n,h=u,d=/[a-z\u00C0-\u00FF] ?\/ ?[a-z\u00C0-\u00FF]/;const g=function(e){let t=e=(e=(e=e||"").toLowerCase()).trim();return e=c(e),!0===d.test(e)&&(e=e.replace(/\/.*/,"")),e=(e=(e=(e=(e=(e=(e=e.replace(/^[#@]/,"")).replace(/[,;.!?]+$/,"")).replace(/[\u0027\u0060\u00B4\u2018\u2019\u201A\u201B\u2032\u2035\u2039\u203A]+/g,"'")).replace(/[\u0022\u00AB\u00BB\u201C\u201D\u201E\u201F\u2033\u2034\u2036\u2037\u2E42\u301D\u301E\u301F\uFF02]+/g,'"')).replace(/\u2026/g,"...")).replace(/\u2013/g,"-")).replace(/([aeiou][ktrp])in$/,"$1ing"),!0===/^(re|un)-?[^aeiou]./.test(e)&&(e=e.replace("-","")),h(e)&&(e=e.replace(/\./g,"")),!1===/^[:;]/.test(e)&&(e=(e=(e=e.replace(/\.{3,}$/g,"")).replace(/[",\.!:;\?\)]+$/g,"")).replace(/^['"\(]+/g,"")),""===(e=(e=e.replace(/[\u200B-\u200D\uFEFF]/g,"")).trim())&&(e=t),e=e.replace(/([0-9]),([0-9])/g,"$1$2")},p=function(e){return e=(e=e.replace(/['’]s$/,"")).replace(/s['’]$/,"s")},m=/^[ \n\t\.\[\](){}⟨⟩:,،、‒–—―…!‹›«»‐\-?‘’;\/⁄·&*•^†‡°¡¿※№÷×ºª%‰+−=‱¶′″‴§~\|‖¦©℗®℠™¤₳฿\u0022\uFF02\u0027\u201C\u201F\u201B\u201E\u2E42\u201A\u2035\u2036\u2037\u301D\u0060\u301F]+/,f=/[ \n\t\.'\[\](){}⟨⟩:,،、‒–—―…!‹›«»‐\-?‘’;\/⁄·&*@•^†‡°¡¿※#№÷×ºª‰+−=‱¶′″‴§~\|‖¦©℗®℠™¤₳฿\u0022\uFF02\u201D\u00B4\u301E]+$/,b=/\//,y=/['’]/,v=/^[a-z]\.([a-z]\.)+/i,w=/^[-+\.][0-9]/,k=/^'[0-9]{2}/;var A=e=>{let t=e,r="",a="";""===(e=(e=e.replace(m,t=>(r=t,"-"!==r&&"+"!==r&&"."!==r||!w.test(e)?"'"===r&&k.test(e)?(r="",t):"":(r="",t)))).replace(f,n=>(a=n,y.test(n)&&/[sn]['’]$/.test(t)&&!1===y.test(r)?(a=a.replace(y,""),"'"):!0===v.test(e)?(a=a.replace(/\./,""),"."):"")))&&(t=t.replace(/ *$/,e=>(a=e||"","")),e=t,r="",a=a);let n=g(e);const i={text:e,clean:n,reduced:p(n),pre:r,post:a};return b.test(e)&&e.split(b).forEach(e=>{i.alias=i.alias||{},i.alias[e.trim()]=!0}),i},D={};!function(e){const t=/^[A-Z][a-z'\u00C0-\u00FF]/,r=/^[A-Z]+s?$/;e.toUpperCase=function(){return this.text=this.text.toUpperCase(),this},e.toLowerCase=function(){return this.text=this.text.toLowerCase(),this},e.toTitleCase=function(){return this.text=this.text.replace(/^ *[a-z\u00C0-\u00FF]/,e=>e.toUpperCase()),this},e.isUpperCase=function(){return r.test(this.text)},e.isTitleCase=function(){return t.test(this.text)},e.titleCase=e.isTitleCase}(D);var $={};!function(e){const t=/(\u0022|\uFF02|\u0027|\u201C|\u2018|\u201F|\u201B|\u201E|\u2E42|\u201A|\u00AB|\u2039|\u2035|\u2036|\u2037|\u301D|\u0060|\u301F)/,r=/(\u0022|\uFF02|\u0027|\u201D|\u2019|\u201D|\u2019|\u201D|\u201D|\u2019|\u00BB|\u203A|\u2032|\u2033|\u2034|\u301E|\u00B4|\u301E)/;e.hasPost=function(e){return-1!==this.post.indexOf(e)},e.hasPre=function(e){return-1!==this.pre.indexOf(e)},e.hasQuote=function(){return t.test(this.pre)||r.test(this.post)},e.hasQuotation=e.hasQuote,e.hasComma=function(){return this.hasPost(",")},e.hasPeriod=function(){return!0===this.hasPost(".")&&!1===this.hasPost("...")},e.hasExclamation=function(){return this.hasPost("!")},e.hasQuestionMark=function(){return this.hasPost("?")||this.hasPost("¿")},e.hasEllipses=function(){return this.hasPost("..")||this.hasPost("…")||this.hasPre("..")||this.hasPre("…")},e.hasSemicolon=function(){return this.hasPost(";")},e.hasSlash=function(){return/\//.test(this.text)},e.hasHyphen=function(){const e=/^(-|–|—)$/;return e.test(this.post)||e.test(this.pre)},e.hasDash=function(){const e=/ (-|–|—) /;return e.test(this.post)||e.test(this.pre)},e.hasContraction=function(){return Boolean(this.implicit)},e.addPunctuation=function(e){return","!==e&&";"!==e||(this.post=this.post.replace(e,"")),this.post=e+this.post,this}}($);var P={};const E=function(e,t,r=3){if(e===t)return 1;if(e.length<r||t.length<r)return 0;const a=function(e,t){let r=e.length,a=t.length;if(0===r)return a;if(0===a)return r;let n=(a>r?a:r)+1;if(Math.abs(r-a)>(n||100))return n||100;let i,o,s,l,u,c,h=[];for(let e=0;e<n;e++)h[e]=[e],h[e].length=n;for(let e=0;e<n;e++)h[0][e]=e;for(let n=1;n<=r;++n)for(o=e[n-1],i=1;i<=a;++i){if(n===i&&h[n][i]>4)return r;s=t[i-1],l=o===s?0:1,u=h[n-1][i]+1,(c=h[n][i-1]+1)<u&&(u=c),(c=h[n-1][i-1]+l)<u&&(u=c);let a=n>1&&i>1&&o===t[i-2]&&e[n-2]===s&&(c=h[n-2][i-2]+l)<u;h[n][i]=a?c:u}return h[r][a]}(e,t);let n=Math.max(e.length,t.length);return 1-(0===n?0:a/n)};let H=function(){};H=function(e,t,r,a){let n=function(e,t,r,a){if(t.id===e.id)return!0;if(!0===t.anything)return!0;if(!0===t.start&&0!==r)return!1;if(!0===t.end&&r!==a-1)return!1;if(void 0!==t.word){if(null!==e.implicit&&e.implicit===t.word)return!0;if(void 0!==e.alias&&e.alias.hasOwnProperty(t.word))return!0;if(!0===t.soft&&t.word===e.root)return!0;if(void 0!==t.fuzzy){let r=E(t.word,e.reduced);if(r>t.fuzzy)return!0;if(!0===t.soft&&(r=E(t.word,e.root),r>t.fuzzy))return!0}return t.word===e.clean||t.word===e.text||t.word===e.reduced}return void 0!==t.tag?!0===e.tags[t.tag]:void 0!==t.method?"function"==typeof e[t.method]&&!0===e[t.method]():void 0!==t.regex?t.regex.test(e.clean):void 0!==t.fastOr?!(!e.implicit||!0!==t.fastOr.hasOwnProperty(e.implicit))||t.fastOr.hasOwnProperty(e.reduced)||t.fastOr.hasOwnProperty(e.text):void 0!==t.choices&&("and"===t.operator?t.choices.every(t=>H(e,t,r,a)):t.choices.some(t=>H(e,t,r,a)))}(e,t,r,a);return!0===t.negative?!n:n};const j=H,N=u,x={};P.doesMatch=function(e,t,r){return j(this,e,t,r)},P.isAcronym=function(){return N(this.text)},P.isImplicit=function(){return""===this.text&&Boolean(this.implicit)},P.isKnown=function(){return Object.keys(this.tags).some(e=>!0!==x[e])},P.setRoot=function(e){let t=e.transforms,r=this.implicit||this.clean;if(this.tags.Plural&&(r=t.toSingular(r,e)),this.tags.Verb&&!this.tags.Negative&&!this.tags.Infinitive){let a=null;this.tags.PastTense?a="PastTense":this.tags.Gerund?a="Gerund":this.tags.PresentTense?a="PresentTense":this.tags.Participle?a="Participle":this.tags.Actor&&(a="Actor"),r=t.toInfinitive(r,e,a)}this.root=r};var F={};const C=n,B=/[\s-]/,G=/^[A-Z-]+$/;F.textOut=function(e,t,r){e=e||{};let a=this.text,n=this.pre,i=this.post;return!0===e.reduced&&(a=this.reduced||""),!0===e.root&&(a=this.root||""),!0===e.implicit&&this.implicit&&(a=this.implicit||""),!0===e.normal&&(a=this.clean||this.text||""),!0===e.root&&(a=this.root||this.reduced||""),!0===e.unicode&&(a=C(a)),!0===e.titlecase&&(this.tags.ProperNoun&&!this.titleCase()||(this.tags.Acronym?a=a.toUpperCase():G.test(a)&&!this.tags.Acronym&&(a=a.toLowerCase()))),!0===e.lowercase&&(a=a.toLowerCase()),!0===e.acronyms&&this.tags.Acronym&&(a=a.replace(/\./g,"")),!0!==e.whitespace&&!0!==e.root||(n="",i=" ",!1!==B.test(this.post)&&!e.last||this.implicit||(i="")),!0!==e.punctuation||e.root||(!0===this.hasPost(".")?i="."+i:!0===this.hasPost("?")?i="?"+i:!0===this.hasPost("!")?i="!"+i:!0===this.hasPost(",")?i=","+i:!0===this.hasEllipses()&&(i="..."+i)),!0!==t&&(n=""),!0!==r&&(i=""),!0===e.abbreviations&&this.tags.Abbreviation&&(i=i.replace(/^\./,"")),n+a+i};var z={};const I={Auxiliary:1,Possessive:1};const O=function(e,t){let r=Object.keys(e.tags);const a=t.tags;return r=r.sort((e,t)=>I[t]||!a[t]?-1:a[t]?a[e]?a[e].lineage.length>a[t].lineage.length?1:a[e].isA.length>a[t].isA.length?-1:0:0:1),r},T={text:!0,tags:!0,implicit:!0,whitespace:!0,clean:!1,id:!1,index:!1,offset:!1,bestTag:!1};z.json=function(e,t){e=e||{};let r={};return(e=Object.assign({},T,e)).text&&(r.text=this.text),e.normal&&(r.normal=this.clean),e.tags&&(r.tags=Object.keys(this.tags)),e.clean&&(r.clean=this.clean),(e.id||e.offset)&&(r.id=this.id),e.implicit&&null!==this.implicit&&(r.implicit=this.implicit),e.whitespace&&(r.pre=this.pre,r.post=this.post),e.bestTag&&(r.bestTag=O(this,t)[0]),r};var V=Object.assign({},D,$,P,F,z),M={},J={};function L(){return"undefined"!=typeof window&&window.document}const S=function(e,t){for(e=e.toString();e.length<t;)e+=" ";return e};J.logTag=function(e,t,r){if(L())return void console.log("%c"+S(e.clean,3)+"  + "+t+" ","color: #6accb2;");let a="[33m"+S(e.clean,15)+"[0m + [32m"+t+"[0m ";r&&(a=S(a,35)+" "+r),console.log(a)},J.logUntag=function(e,t,r){if(L())return void console.log("%c"+S(e.clean,3)+"  - "+t+" ","color: #AB5850;");let a="[33m"+S(e.clean,3)+" [31m - #"+t+"[0m ";r&&(a=S(a,35)+" "+r),console.log(a)},J.isArray=function(e){return"[object Array]"===Object.prototype.toString.call(e)},J.titleCase=e=>e.charAt(0).toUpperCase()+e.substr(1);const _=J,K=function(e,t,r,a){let n=a.tags;if(""===t||"."===t||"-"===t)return;if("#"===t[0]&&(t=t.replace(/^#/,"")),t=_.titleCase(t),!0===e.tags[t])return;const i=a.isVerbose();!0===i&&_.logTag(e,t,r),e.tags[t]=!0,!0===n.hasOwnProperty(t)&&(n[t].isA.forEach(t=>{e.tags[t]=!0,!0===i&&_.logTag(e,"→ "+t)}),e.unTag(n[t].notA,"←",a))};const q=J,W=/^[a-z]/,R=function(e,t,r,a){const n=a.isVerbose();if("*"===t)return e.tags={},e;var i;t=t.replace(/^#/,""),!0===W.test(t)&&(t=(i=t).charAt(0).toUpperCase()+i.substr(1)),!0===e.tags[t]&&(delete e.tags[t],!0===n&&q.logUntag(e,t,r));const o=a.tags;if(o[t]){let r=o[t].lineage;for(let t=0;t<r.length;t++)!0===e.tags[r[t]]&&(delete e.tags[r[t]],!0===n&&q.logUntag(e," - "+r[t]))}return e};const U=function(e,t,r){const a=r.tags;if("#"===t[0]&&(t=t.replace(/^#/,"")),void 0===a[t])return!0;let n=a[t].notA||[];for(let t=0;t<n.length;t++)if(!0===e.tags[n[t]])return!1;return void 0===a[t].isA||U(e,a[t].isA,r)};const Q=function(e,t,r,a){if("string"!=typeof t)for(let n=0;n<t.length;n++)K(e,t[n],r,a);else K(e,t,r,a)},Z=function(e,t,r,a){if("string"!=typeof t&&t)for(let n=0;n<t.length;n++)R(e,t[n],r,a);else R(e,t,r,a)},X=U;M.tag=function(e,t,r){return Q(this,e,t,r),this},M.tagSafe=function(e,t,r){return X(this,e,r)&&Q(this,e,t,r),this},M.unTag=function(e,t,r){return Z(this,e,t,r),this},M.canBe=function(e,t){return X(this,e,t)};const Y=t,ee=A,te=V,re=M;class ae{constructor(e=""){e=String(e);let t=ee(e);this.text=t.text||"",this.clean=t.clean,this.reduced=t.reduced,this.root=null,this.implicit=null,this.pre=t.pre||"",this.post=t.post||"",this.tags={},this.prev=null,this.next=null,this.id=Y(t.clean),this.isA="Term",t.alias&&(this.alias=t.alias)}set(e){let t=ee(e);return this.text=t.text,this.clean=t.clean,this.reduced=t.reduced,this.root=null,this.implicit=null,this}}ae.prototype.clone=function(){let e=new ae(this.text);return e.pre=this.pre,e.post=this.post,e.clean=this.clean,e.reduced=this.reduced,e.root=this.root,e.implicit=this.implicit,e.tags=Object.assign({},this.tags),e},Object.assign(ae.prototype,te),Object.assign(ae.prototype,re);var ne=ae,ie={terms:function(e){if(0===this.length)return[];if(this.cache.terms)return void 0!==e?this.cache.terms[e]:this.cache.terms;let t=[this.pool.get(this.start)];for(let r=0;r<this.length-1;r+=1){let a=t[t.length-1].next;if(null===a){console.error("Compromise error: Linked list broken in phrase '"+this.start+"'");break}let n=this.pool.get(a);if(t.push(n),void 0!==e&&e===r)return t[e]}return void 0===e&&(this.cache.terms=t),void 0!==e?t[e]:t},clone:function(e){if(e){let e=this.buildFrom(this.start,this.length);return e.cache=this.cache,e}let t=this.terms().map(e=>e.clone());return t.forEach((e,r)=>{this.pool.add(e),t[r+1]&&(e.next=t[r+1].id),t[r-1]&&(e.prev=t[r-1].id)}),this.buildFrom(t[0].id,t.length)},lastTerm:function(){let e=this.terms();return e[e.length-1]},hasId:function(e){if(0===this.length||!e)return!1;if(this.start===e)return!0;if(this.cache.terms){let t=this.cache.terms;for(let r=0;r<t.length;r++)if(t[r].id===e)return!0;return!1}let t=this.start;for(let r=0;r<this.length-1;r+=1){let r=this.pool.get(t);if(void 0===r)return console.error(`Compromise error: Linked list broken. Missing term '${t}' in phrase '${this.start}'\n`),!1;if(r.next===e)return!0;t=r.next}return!1},wordCount:function(){return this.terms().filter(e=>""!==e.text).length},fullSentence:function(){let e=this.terms(0);for(;e.prev;)e=this.pool.get(e.prev);let t=e.id,r=1;for(;e.next;)e=this.pool.get(e.next),r+=1;return this.buildFrom(t,r)}},oe={};oe.text=function(e={},t,r){"string"==typeof e&&(e="normal"===e?{whitespace:!0,unicode:!0,lowercase:!0,punctuation:!0,acronyms:!0,abbreviations:!0,implicit:!0,normal:!0}:"clean"===e?{titlecase:!1,lowercase:!0,punctuation:!0,whitespace:!0,unicode:!0,implicit:!0,normal:!0}:"reduced"===e?{punctuation:!1,titlecase:!1,lowercase:!0,whitespace:!0,unicode:!0,implicit:!0,reduced:!0}:"implicit"===e?{punctuation:!0,implicit:!0,whitespace:!0,trim:!0}:"root"===e?{titlecase:!1,lowercase:!0,punctuation:!0,whitespace:!0,unicode:!0,implicit:!0,root:!0}:{});let a=this.terms(),n=!1;a[0]&&null===a[0].prev&&null===a[a.length-1].next&&(n=!0);let i=a.reduce((i,o,s)=>{if(0===s&&""===o.text&&null!==o.implicit&&!e.implicit)return i;e.last=r&&s===a.length-1;let l=!0,u=!0;return!1===n&&(0===s&&t&&(l=!1),s===a.length-1&&r&&(u=!1)),i+o.textOut(e,l,u)},"");return!0===n&&r&&(i=i.replace(/ +$/,"")),!0===e.trim&&(i=i.trim()),i};var se={trim:function(){let e=this.terms();if(e.length>0){e[0].pre=e[0].pre.replace(/^\s+/,"");let t=e[e.length-1];t.post=t.post.replace(/\s+$/,"")}return this}},le={};const ue=/[.?!]\s*$/,ce=function(e,t){t[0].pre=e[0].pre;let r=e[e.length-1],a=t[t.length-1];a.post=function(e,t){if(ue.test(t))return t+e.match(/\s*$/);return e}(r.post,a.post),r.post="",""===r.post&&(r.post+=" ")};const he=/ /;const de=function(e,t,r){let a=e.terms(),n=t.terms();ce(a,n),function(e,t,r){let a=e[e.length-1],n=t[t.length-1],i=a.next;a.next=t[0].id,n.next=i,i&&(r.get(i).prev=n.id);let o=e[0].id;o&&(t[0].prev=o)}(a,n,e.pool);let i=[e],o=e.start,s=[r];return s=s.concat(r.parents()),s.forEach(e=>{let t=e.list.filter(e=>e.hasId(o));i=i.concat(t)}),i=function(e){return e.filter((t,r)=>e.indexOf(t)===r)}(i),i.forEach(e=>{e.length+=t.length}),e.cache={},e},ge=function(e,t,r){const a=e.start;let n=t.terms();!function(e){let t=e[e.length-1];!1===he.test(t.post)&&(t.post+=" ")}(n),function(e,t,r){let a=r[r.length-1];a.next=e.start;let n=e.pool,i=n.get(e.start);i.prev&&(n.get(i.prev).next=t.start);r[0].prev=e.terms(0).prev,e.terms(0).prev=a.id}(e,t,n);let i=[e],o=[r];return o=o.concat(r.parents()),o.forEach(e=>{let r=e.list.filter(e=>e.hasId(a)||e.hasId(t.start));i=i.concat(r)}),i=function(e){return e.filter((t,r)=>e.indexOf(t)===r)}(i),i.forEach(e=>{e.length+=t.length,e.start===a&&(e.start=t.start),e.cache={}}),e},pe=function(e,t){let r=t.pool(),a=e.terms(),n=r.get(a[0].prev)||{},i=r.get(a[a.length-1].next)||{};a[0].implicit&&n.implicit&&(n.set(n.implicit),n.post+=" "),function(e,t,r,a){let n=e.parents();n.push(e),n.forEach(e=>{let n=e.list.find(e=>e.hasId(t));n&&(n.length-=r,n.start===t&&(n.start=a.id),n.cache={})}),e.list=e.list.filter(e=>!(!e.start||!e.length))}(t,e.start,e.length,i),n&&(n.next=i.id),i&&(i.prev=n.id)};le.append=function(e,t){return de(this,e,t),this},le.prepend=function(e,t){return ge(this,e,t),this},le.delete=function(e){return pe(this,e),this},le.replace=function(e,t){let r=this.length;de(this,e,t);let a=this.buildFrom(this.start,this.length);a.length=r,pe(a,t)},le.splitOn=function(e){let t=this.terms(),r={before:null,match:null,after:null},a=t.findIndex(t=>t.id===e.start);if(-1===a)return r;let n=t.slice(0,a);n.length>0&&(r.before=this.buildFrom(n[0].id,n.length));let i=t.slice(a,a+e.length);i.length>0&&(r.match=this.buildFrom(i[0].id,i.length));let o=t.slice(a+e.length,t.length);return o.length>0&&(r.after=this.buildFrom(o[0].id,o.length,this.pool)),r};var me={json:function(e={},t){let r={};return e.text&&(r.text=this.text()),e.normal&&(r.normal=this.text("normal")),e.clean&&(r.clean=this.text("clean")),e.reduced&&(r.reduced=this.text("reduced")),e.implicit&&(r.implicit=this.text("implicit")),e.root&&(r.root=this.text("root")),e.trim&&(r.text&&(r.text=r.text.trim()),r.normal&&(r.normal=r.normal.trim()),r.reduced&&(r.reduced=r.reduced.trim())),e.terms&&(!0===e.terms&&(e.terms={}),r.terms=this.terms().map(r=>r.json(e.terms,t))),r}},fe={lookAhead:function(e){e||(e=".*");let t=this.pool,r=[];const a=function(e){let n=t.get(e);n&&(r.push(n),n.prev&&a(n.next))};let n=this.terms(),i=n[n.length-1];return a(i.next),0===r.length?[]:this.buildFrom(r[0].id,r.length).match(e)},lookBehind:function(e){e||(e=".*");let t=this.pool,r=[];const a=function(e){let n=t.get(e);n&&(r.push(n),n.prev&&a(n.prev))};let n=t.get(this.start);return a(n.prev),0===r.length?[]:this.buildFrom(r[r.length-1].id,r.length).match(e)}},be=Object.assign({},ie,oe,se,le,me,fe),ye={};var ve,we=function(e,t){if(0===t.length)return!0;for(let e=0;e<t.length;e+=1){let r=t[e];if(!0!==r.optional&&!0!==r.negative&&!0===r.start&&e>0)return!0;if(!0===r.anything&&!0===r.negative)return!0}return!1},ke={};(ve=ke).getGreedy=function(e,t){let r=Object.assign({},e.regs[e.r],{start:!1,end:!1}),a=e.t;for(;e.t<e.terms.length;e.t+=1){if(t&&e.terms[e.t].doesMatch(t,e.start_i+e.t,e.phrase_length))return e.t;let n=e.t-a+1;if(void 0!==r.max&&n===r.max)return e.t;if(!1===e.terms[e.t].doesMatch(r,e.start_i+e.t,e.phrase_length))return void 0!==r.min&&n<r.min?null:e.t}return e.t},ve.greedyTo=function(e,t){let r=e.t;if(!t)return e.terms.length;for(;r<e.terms.length;r+=1)if(!0===e.terms[r].doesMatch(t,e.start_i+r,e.phrase_length))return r;return null},ve.isEndGreedy=function(e,t){if(!0===e.end&&!0===e.greedy&&t.start_i+t.t<t.phrase_length-1){let r=Object.assign({},e,{end:!1});if(!0===t.terms[t.t].doesMatch(r,t.start_i+t.t,t.phrase_length))return!0}return!1},ve.doOrBlock=function(e,t=0){let r=e.regs[e.r],a=!1;for(let n=0;n<r.choices.length;n+=1){let i=r.choices[n];if(a=i.every((r,a)=>{let n=0,i=e.t+a+t+n;if(void 0===e.terms[i])return!1;let o=e.terms[i].doesMatch(r,i+e.start_i,e.phrase_length);if(!0===o&&!0===r.greedy)for(let t=1;t<e.terms.length;t+=1){let a=e.terms[i+t];if(a){if(!0!==a.doesMatch(r,e.start_i+t,e.phrase_length))break;n+=1}}return t+=n,o}),a){t+=i.length;break}}return a&&!0===r.greedy?ve.doOrBlock(e,t):t},ve.doAndBlock=function(e){let t=0;return!0===e.regs[e.r].choices.every(r=>{let a=r.every((t,r)=>{let a=e.t+r;return void 0!==e.terms[a]&&e.terms[a].doesMatch(t,a,e.phrase_length)});return!0===a&&r.length>t&&(t=r.length),a})&&t},ve.getGroup=function(e,t,r){if(e.groups[e.groupId])return e.groups[e.groupId];const a=e.terms[t].id;return e.groups[e.groupId]={group:String(r),start:a,length:0},e.groups[e.groupId]};const Ae=t,De=ke;var $e=function(e,t,r,a){let n={t:0,terms:e,r:0,regs:t,groups:{},start_i:r,phrase_length:a,hasGroup:!1,groupId:null,previousGroup:null};for(;n.r<t.length;n.r+=1){let e=t[n.r];if(n.hasGroup="string"==typeof e.named||"number"==typeof e.named,!0===n.hasGroup){const r=t[n.r-1];r&&r.named===e.named&&n.previousGroup?n.groupId=n.previousGroup:(n.groupId=Ae(e.named),n.previousGroup=n.groupId)}if(!n.terms[n.t]){if(!1===t.slice(n.r).some(e=>!e.optional))break;return null}if(!0===e.anything&&!0===e.greedy){let r=De.greedyTo(n,t[n.r+1]);if(null===r||0===r)return null;if(void 0!==e.min&&r-n.t<e.min)return null;if(void 0!==e.max&&r-n.t>e.max){n.t=n.t+e.max;continue}if(!0===n.hasGroup){De.getGroup(n,n.t,e.named).length=r-n.t}n.t=r;continue}if(void 0!==e.choices&&"or"===e.operator){let t=De.doOrBlock(n);if(t){if(!0===e.negative)return null;if(!0===n.hasGroup){De.getGroup(n,n.t,e.named).length+=t}n.t+=t;continue}if(!e.optional)return null}if(void 0!==e.choices&&"and"===e.operator){let t=De.doAndBlock(n);if(t){if(!0===e.negative)return null;if(!0===n.hasGroup){De.getGroup(n,n.t,e.named).length+=t}n.t+=t;continue}if(!e.optional)return null}let r=n.terms[n.t],i=r.doesMatch(e,n.start_i+n.t,n.phrase_length);if(!0===e.anything||!0===i||De.isEndGreedy(e,n)){let i=n.t;if(e.optional&&t[n.r+1]&&e.negative)continue;if(e.optional&&t[n.r+1]){let a=r.doesMatch(t[n.r+1],n.start_i+n.t,n.phrase_length);if(e.negative||a){let e=n.terms[n.t+1];e&&e.doesMatch(t[n.r+1],n.start_i+n.t,n.phrase_length)||(n.r+=1)}}if(n.t+=1,!0===e.end&&n.t!==n.terms.length&&!0!==e.greedy)return null;if(!0===e.greedy){if(n.t=De.getGreedy(n,t[n.r+1]),null===n.t)return null;if(e.min&&e.min>n.t)return null;if(!0===e.end&&n.start_i+n.t!==a)return null}if(!0===n.hasGroup){const t=De.getGroup(n,i,e.named);n.t>1&&e.greedy?t.length+=n.t-i:t.length++}}else{if(e.negative){let t=Object.assign({},e);if(t.negative=!1,!0===n.terms[n.t].doesMatch(t,n.start_i+n.t,n.phrase_length))return null}if(!0!==e.optional){if(n.terms[n.t].isImplicit()&&t[n.r-1]&&n.terms[n.t+1]){if(n.terms[n.t-1]&&n.terms[n.t-1].implicit===t[n.r-1].word)return null;if(n.terms[n.t+1].doesMatch(e,n.start_i+n.t,n.phrase_length)){n.t+=2;continue}}return null}}}return{match:n.terms.slice(0,n.t),groups:n.groups}};var Pe=function(e,t,r){if(!r||0===r.length)return r;if(t.some(e=>e.end)){let t=e[e.length-1];r=r.filter(({match:e})=>-1!==e.indexOf(t))}return r};const Ee=/(?:^|\s)([\!\[\^]*(?:<[^<]*>)?\/.*?[^\\\/]\/[\?\]\+\*\$~]*)(?:\s|$)/,He=/([\!\[\^]*(?:<[^<]*>)?\([^\)]+[^\\\)]\)[\?\]\+\*\$~]*)(?:\s|$)/,je=/ /g,Ne=e=>/^[\!\[\^]*(<[^<]*>)?\//.test(e)&&/\/[\?\]\+\*\$~]*$/.test(e),xe=function(e){return e=(e=e.map(e=>e.trim())).filter(e=>e)};var Fe=function(e){let t=e.split(Ee),r=[];t.forEach(e=>{Ne(e)?r.push(e):r=r.concat(e.split(He))}),r=xe(r);let a=[];return r.forEach(e=>{(e=>/^[\!\[\^]*(<[^<]*>)?\(/.test(e)&&/\)[\?\]\+\*\$~]*$/.test(e))(e)||Ne(e)?a.push(e):a=a.concat(e.split(je))}),a=xe(a),a};const Ce=/\{([0-9]+,?[0-9]*)\}/,Be=/&&/,Ge=new RegExp(/^<\s*?(\S+)\s*?>/),ze=function(e){return e[e.length-1]},Ie=function(e){return e[0]},Oe=function(e){return e.substr(1)},Te=function(e){return e.substr(0,e.length-1)},Ve=function(e){return e=Oe(e),e=Te(e)},Me=function(e){let t={};for(let r=0;r<2;r+=1){if("$"===ze(e)&&(t.end=!0,e=Te(e)),"^"===Ie(e)&&(t.start=!0,e=Oe(e)),("["===Ie(e)||"]"===ze(e))&&(t.named=!0,"["===Ie(e)?t.groupType="]"===ze(e)?"single":"start":t.groupType="end",e=(e=e.replace(/^\[/,"")).replace(/\]$/,""),"<"===Ie(e))){const r=Ge.exec(e);r.length>=2&&(t.named=r[1],e=e.replace(r[0],""))}if("+"===ze(e)&&(t.greedy=!0,e=Te(e)),"*"!==e&&"*"===ze(e)&&"\\*"!==e&&(t.greedy=!0,e=Te(e)),"?"===ze(e)&&(t.optional=!0,e=Te(e)),"!"===Ie(e)&&(t.negative=!0,e=Oe(e)),"("===Ie(e)&&")"===ze(e)){Be.test(e)?(t.choices=e.split(Be),t.operator="and"):(t.choices=e.split("|"),t.operator="or"),t.choices[0]=Oe(t.choices[0]);let r=t.choices.length-1;t.choices[r]=Te(t.choices[r]),t.choices=t.choices.map(e=>e.trim()),t.choices=t.choices.filter(e=>e),t.choices=t.choices.map(e=>e.split(/ /g).map(Me)),e=""}if("/"===Ie(e)&&"/"===ze(e))return e=Ve(e),t.regex=new RegExp(e),t;if("~"===Ie(e)&&"~"===ze(e))return e=Ve(e),t.soft=!0,t.word=e,t}return!0===Ce.test(e)&&(e=e.replace(Ce,(e,r)=>{let a=r.split(/,/g);return 1===a.length?(t.min=Number(a[0]),t.max=Number(a[0])):(t.min=Number(a[0]),t.max=Number(a[1]||999)),t.greedy=!0,t.optional=!0,""})),"#"===Ie(e)?(t.tag=Oe(e),t.tag=(r=t.tag).charAt(0).toUpperCase()+r.substr(1),t):"@"===Ie(e)?(t.method=Oe(e),t):"."===e?(t.anything=!0,t):"*"===e?(t.anything=!0,t.greedy=!0,t.optional=!0,t):(e&&(e=(e=e.replace("\\*","*")).replace("\\.","."),t.word=e.toLowerCase()),t);// removed by dead control flow
 var r; };const Je=Fe,Le=Me,Se=function(e,t={}){return e.filter(e=>e.groupType).length>0&&(e=function(e){let t,r=!1,a=-1;for(let n=0;n<e.length;n++){const i=e[n];"single"!==i.groupType||!0!==i.named?("start"===i.groupType&&(r=!0,"string"==typeof i.named||"number"==typeof i.named?t=i.named:(a+=1,t=a)),r&&(i.named=t),"end"===i.groupType&&(r=!1)):(a+=1,i.named=a)}return e}(e)),t.fuzzy||(e=function(e){return e.map(e=>{if(void 0!==e.choices&&!0===e.choices.every(e=>{if(1!==e.length)return!1;let t=e[0];return void 0!==t.word&&!0!==t.negative&&!0!==t.optional&&!0!==t.method})){let t={};e.choices.forEach(e=>{t[e[0].word]=!0}),e.fastOr=t,delete e.choices}return e})}(e)),e};var _e=function(e,t={}){if(null==e||""===e)return[];if("object"==typeof e){if(function(e){return"[object Array]"===Object.prototype.toString.call(e)}(e)){if(0===e.length||!e[0])return[];if("object"==typeof e[0])return e;if("string"==typeof e[0])return function(e){return[{choices:e.map(e=>[{word:e}]),operator:"or"}]}(e)}return e&&"Doc"===e.isA?function(e){if(!e||!e.list||!e.list[0])return[];let t=[];return e.list.forEach(e=>{let r=[];e.terms().forEach(e=>{r.push(e.id)}),t.push(r)}),[{idBlocks:t}]}(e):[]}"number"==typeof e&&(e=String(e));let r=Je(e);return r=r.map(e=>Le(e)),r=Se(r,t),r=function(e,t){return!0===t.fuzzy&&(t.fuzzy=.85),"number"==typeof t.fuzzy&&(e=e.map(e=>(t.fuzzy>0&&e.word&&(e.fuzzy=t.fuzzy),e.choices&&e.choices.forEach(e=>{e.forEach(e=>{e.fuzzy=t.fuzzy})}),e))),e}(r,t),r};const Ke=we,qe=$e,We=Pe,Re=_e,Ue=function(e,t){let r=[],a=t[0].idBlocks;for(let t=0;t<e.length;t+=1)a.forEach(a=>{if(0===a.length)return;a.every((r,a)=>e[t+a].id===r)&&(r.push({match:e.slice(t,t+a.length)}),t+=a.length-1)});return r};var Qe=function(e,t,r=!1){if("string"==typeof t&&(t=Re(t)),!0===Ke(e,t))return[];const a=t.filter(e=>!0!==e.optional&&!0!==e.negative).length;let n=e.terms(),i=[];if(t[0].idBlocks){let e=Ue(n,t);if(e&&e.length>0)return We(n,t,e)}if(!0===t[0].start){let e=qe(n,t,0,n.length);return e&&e.match&&e.match.length>0&&(e.match=e.match.filter(e=>e),i.push(e)),We(n,t,i)}for(let e=0;e<n.length&&!(e+a>n.length);e+=1){let a=qe(n.slice(e),t,e,n.length);if(a&&a.match&&a.match.length>0&&(e+=a.match.length-1,a.match=a.match.filter(e=>e),i.push(a),!0===r))return We(n,t,i)}return We(n,t,i)};const Ze=Qe;const Xe=Qe,Ye=function(e,t){let r={};Ze(e,t).forEach(({match:e})=>{e.forEach(e=>{r[e.id]=!0})});let a=e.terms(),n=[],i=[];return a.forEach(e=>{!0!==r[e.id]?i.push(e):i.length>0&&(n.push(i),i=[])}),i.length>0&&n.push(i),n};ye.match=function(e,t=!1){let r=Xe(this,e,t);return r=r.map(({match:e,groups:t})=>{let r=this.buildFrom(e[0].id,e.length,t);return r.cache.terms=e,r}),r},ye.has=function(e){return Xe(this,e,!0).length>0},ye.not=function(e){let t=Ye(this,e);return t=t.map(e=>this.buildFrom(e[0].id,e.length)),t},ye.canBe=function(e,t){let r=[],a=this.terms(),n=!1;for(let i=0;i<a.length;i+=1){let o=a[i].canBe(e,t);!0===o&&(!0===n?r[r.length-1].push(a[i]):r.push([a[i]]),n=o)}return r=r.filter(e=>e.length>0).map(e=>this.buildFrom(e[0].id,e.length)),r};const et=be,tt=ye;class rt{constructor(e,t,r){this.start=e,this.length=t,this.isA="Phrase",Object.defineProperty(this,"pool",{enumerable:!1,writable:!0,value:r}),Object.defineProperty(this,"cache",{enumerable:!1,writable:!0,value:{}}),Object.defineProperty(this,"groups",{enumerable:!1,writable:!0,value:{}})}}rt.prototype.buildFrom=function(e,t,r){let a=new rt(e,t,this.pool);return r&&Object.keys(r).length>0?a.groups=r:a.groups=this.groups,a},Object.assign(rt.prototype,tt),Object.assign(rt.prototype,et);const at={term:"terms"};Object.keys(at).forEach(e=>rt.prototype[e]=rt.prototype[at[e]]);var nt=rt;class it{constructor(e={}){Object.defineProperty(this,"words",{enumerable:!1,value:e})}add(e){return this.words[e.id]=e,this}get(e){return this.words[e]}remove(e){delete this.words[e]}merge(e){return Object.assign(this.words,e.words),this}stats(){return{words:Object.keys(this.words).length}}}it.prototype.clone=function(){let e=Object.keys(this.words).reduce((e,t)=>{let r=this.words[t].clone();return e[r.id]=r,e},{});return new it(e)};var ot=it;var st=e=>{e.forEach((t,r)=>{r>0&&(t.prev=e[r-1].id),e[r+1]&&(t.next=e[r+1].id)})};const lt=/(\S.+?[.!?\u203D\u2E18\u203C\u2047-\u2049])(?=\s+|$)/g,ut=/\S/,ct=/[ .][A-Z]\.? *$/i,ht=/(?:\u2026|\.{2,}) *$/,dt=/((?:\r?\n|\r)+)/,gt=/[a-z0-9\u00C0-\u00FF\u00a9\u00ae\u2000-\u3300\ud000-\udfff]/i,pt=/^\s+/,mt=function(e,t,r,a){if(a.hasLetter=function(e,t){return t||gt.test(e)}(t,a.hasLetter),!a.hasLetter)return!1;if(function(e,t){return-1!==t.indexOf(".")&&ct.test(e)}(e,t))return!1;if(function(e,t){return-1!==t.indexOf(".")&&ht.test(e)}(e,t))return!1;let n=e.replace(/[.!?\u203D\u2E18\u203C\u2047-\u2049] *$/,"").split(" "),i=n[n.length-1].toLowerCase();return!r.hasOwnProperty(i)};var ft=function(e,t){let r=t.cache.abbreviations;e=e||"";let a=[],n=[];if(!(e=String(e))||"string"!=typeof e||!1===ut.test(e))return a;let i=function(e){let t=[],r=e.split(dt);for(let e=0;e<r.length;e++){let a=r[e].split(lt);for(let e=0;e<a.length;e++)t.push(a[e])}return t}(e=e.replace(" "," "));for(let e=0;e<i.length;e++){let t=i[e];if(void 0!==t&&""!==t){if(!1===ut.test(t)){if(n[n.length-1]){n[n.length-1]+=t;continue}if(i[e+1]){i[e+1]=t+i[e+1];continue}}n.push(t)}}let o=n[0]||"";const s={hasLetter:!1};for(let e=0;e<n.length;e++){let t=n[e];n[e+1]&&!1===mt(t,o,r,s)?(o=n[e+1]||"",n[e+1]=t+o):t&&t.length>0&&(a.push(t),o=n[e+1]||"",s.hasLetter=!1),n[e]=""}if(0===a.length)return[e];for(let e=1;e<a.length;e+=1){let t=a[e].match(pt);null!==t&&(a[e-1]+=t[0],a[e]=a[e].replace(pt,""))}return a};const bt=/\S/,yt=/^[!?.]+$/,vt=/(\S+)/,wt=/[a-z] ?\/ ?[a-z]*$/;let kt=[".","?","!",":",";","-","–","—","--","...","(",")","[","]",'"',"'","`"];kt=kt.reduce((e,t)=>(e[t]=!0,e),{});const At=function(e){if(!0===/^(re|un|micro|macro|trans|bi|mono|over)-?[^aeiou]./.test(e))return!1;if(!0===/^([a-z\u00C0-\u00FF/]+)(-|–|—)(like|ish|less|able)/i.test(e))return!1;if(!0===/^([a-z\u00C0-\u00FF`"'/]+)(-|–|—)([a-z0-9\u00C0-\u00FF].*)/i.test(e))return!0;return!0===/^([0-9]{1,4})(-|–|—)([a-z\u00C0-\u00FF`"'/-]+$)/i.test(e)},Dt=function(e){let t=[];const r=e.split(/[-–—]/);let a="-",n=e.match(/[-–—]/);n&&n[0]&&(a=n);for(let e=0;e<r.length;e++)e===r.length-1?t.push(r[e]):t.push(r[e]+a);return t};const $t=ne,Pt=nt,Et=ot,Ht=st,jt=ft,Nt=function(e){let t=[],r=[];if("number"==typeof(e=e||"")&&(e=String(e)),function(e){return"[object Array]"===Object.prototype.toString.call(e)}(e))return e;const a=e.split(vt);for(let e=0;e<a.length;e++)!0!==At(a[e])?r.push(a[e]):r=r.concat(Dt(a[e]));let n="";for(let e=0;e<r.length;e++){let a=r[e];!0===bt.test(a)&&!1===kt.hasOwnProperty(a)&&!1===yt.test(a)?(t.length>0?(t[t.length-1]+=n,t.push(a)):t.push(n+a),n=""):n+=a}return n&&(0===t.length&&(t[0]=""),t[t.length-1]+=n),t=function(e){for(let t=1;t<e.length-1;t++)wt.test(e[t])&&(e[t-1]+=e[t]+e[t+1],e[t]=null,e[t+1]=null);return e}(t),t=function(e){const t=/^[0-9]{1,4}(:[0-9][0-9])?([a-z]{1,2})? ?(-|–|—) ?$/,r=/^[0-9]{1,4}([a-z]{1,2})? ?$/;for(let a=0;a<e.length-1;a+=1)e[a+1]&&t.test(e[a])&&r.test(e[a+1])&&(e[a]=e[a]+e[a+1],e[a+1]=null);return e}(t),t=t.filter(e=>e),t};var xt=function(e="",t,r){let a=null;return"string"!=typeof e&&("number"==typeof e?e=String(e):function(e){return"[object Array]"===Object.prototype.toString.call(e)}(e)&&(a=e)),a=a||jt(e,t),a=a.map(e=>Nt(e)),r=r||new Et,a.map(e=>{e=e.map(e=>{let t=new $t(e);return r.add(t),t}),Ht(e);let t=new Pt(e[0].id,e.length,r);return t.cache.terms=e,t})};const Ft=ne,Ct=nt,Bt=ot,Gt=st;var zt=function(e,t){let r=new Bt;return e.map((e,a)=>{let n=e.terms.map((n,i)=>{let o=new Ft(n.text);return o.pre=void 0!==n.pre?n.pre:"",void 0===n.post&&(n.post=" ",i>=e.terms.length-1&&(n.post=". ",a>=e.terms.length-1&&(n.post="."))),o.post=void 0!==n.post?n.post:" ",n.tags&&n.tags.forEach(e=>o.tag(e,"",t)),r.add(o),o});return Gt(n),new Ct(n[0].id,n.length,r)})};const It=["Person","Place","Organization"];const Ot=["Noun","Verb","Adjective","Adverb","Value","QuestionWord"];const Tt={Noun:"blue",Verb:"green",Negative:"green",Date:"red",Value:"red",Adjective:"magenta",Preposition:"cyan",Conjunction:"cyan",Determiner:"cyan",Adverb:"cyan"};const Vt=function(e){return Object.keys(e).forEach(t=>{e[t].color?e[t].color=e[t].color:Tt[t]?e[t].color=Tt[t]:e[t].isA.some(r=>!!Tt[r]&&(e[t].color=Tt[r],!0))}),e},Mt=function(e){return Object.keys(e).forEach(t=>{let r=e[t],a=r.isA.length;for(let t=0;t<a;t++){let a=r.isA[t];e[a]&&(r.isA=r.isA.concat(e[a].isA))}r.isA=function(e){return e.filter((e,t,r)=>r.indexOf(e)===t)}(r.isA)}),e},Jt=function(e){let t=Object.keys(e);return t.forEach(r=>{let a=e[r];a.notA=a.notA||[],a.isA.forEach(t=>{if(e[t]&&e[t].notA){let r="string"==typeof e[t].notA?[e[t].isA]:e[t].notA||[];a.notA=a.notA.concat(r)}});for(let n=0;n<t.length;n++){const i=t[n];-1!==e[i].notA.indexOf(r)&&a.notA.push(i)}a.notA=function(e){return e.filter((e,t,r)=>r.indexOf(e)===t)}(a.notA)}),e},Lt=function(e){let t=Object.keys(e);return t.forEach(r=>{let a=e[r];a.lineage=[];for(let n=0;n<t.length;n++)-1!==e[t[n]].isA.indexOf(r)&&a.lineage.push(t[n])}),e};var St=function(e){return e=function(e){return Object.keys(e).forEach(t=>{let r=e[t];r.isA=r.isA||[],"string"==typeof r.isA&&(r.isA=[r.isA]),r.notA=r.notA||[],"string"==typeof r.notA&&(r.notA=[r.notA])}),e}(e),e=Mt(e),e=Jt(e),e=Vt(e),e=Lt(e)};const _t={Noun:{notA:["Verb","Adjective","Adverb"]},Singular:{isA:"Noun",notA:"Plural"},ProperNoun:{isA:"Noun"},Person:{isA:["ProperNoun","Singular"],notA:["Place","Organization","Date"]},FirstName:{isA:"Person"},MaleName:{isA:"FirstName",notA:["FemaleName","LastName"]},FemaleName:{isA:"FirstName",notA:["MaleName","LastName"]},LastName:{isA:"Person",notA:["FirstName"]},NickName:{isA:"Person",notA:["FirstName","LastName"]},Honorific:{isA:"Noun",notA:["FirstName","LastName","Value"]},Place:{isA:"Singular",notA:["Person","Organization"]},Country:{isA:["Place","ProperNoun"],notA:["City"]},City:{isA:["Place","ProperNoun"],notA:["Country"]},Region:{isA:["Place","ProperNoun"]},Address:{isA:"Place"},Organization:{isA:["Singular","ProperNoun"],notA:["Person","Place"]},SportsTeam:{isA:"Organization"},School:{isA:"Organization"},Company:{isA:"Organization"},Plural:{isA:"Noun",notA:["Singular"]},Uncountable:{isA:"Noun"},Pronoun:{isA:"Noun",notA:It},Actor:{isA:"Noun",notA:It},Activity:{isA:"Noun",notA:["Person","Place"]},Unit:{isA:"Noun",notA:It},Demonym:{isA:["Noun","ProperNoun"],notA:It},Possessive:{isA:"Noun"}},Kt={Verb:{notA:["Noun","Adjective","Adverb","Value","Expression"]},PresentTense:{isA:"Verb",notA:["PastTense","FutureTense"]},Infinitive:{isA:"PresentTense",notA:["PastTense","Gerund"]},Imperative:{isA:"Infinitive"},Gerund:{isA:"PresentTense",notA:["PastTense","Copula","FutureTense"]},PastTense:{isA:"Verb",notA:["FutureTense"]},FutureTense:{isA:"Verb"},Copula:{isA:"Verb"},Modal:{isA:"Verb",notA:["Infinitive"]},PerfectTense:{isA:"Verb",notA:"Gerund"},Pluperfect:{isA:"Verb"},Participle:{isA:"PastTense"},PhrasalVerb:{isA:"Verb"},Particle:{isA:"PhrasalVerb"},Auxiliary:{notA:["Noun","Adjective","Value"]}},qt={Value:{notA:["Verb","Adjective","Adverb"]},Ordinal:{isA:"Value",notA:["Cardinal"]},Cardinal:{isA:"Value",notA:["Ordinal"]},Fraction:{isA:"Value",notA:["Noun"]},RomanNumeral:{isA:"Cardinal",notA:["Ordinal","TextValue"]},TextValue:{isA:"Value",notA:["NumericValue"]},NumericValue:{isA:"Value",notA:["TextValue"]},Money:{isA:"Cardinal"},Percent:{isA:"Value"}},Wt={Adjective:{notA:["Noun","Verb","Adverb","Value"]},Comparable:{isA:["Adjective"]},Comparative:{isA:["Adjective"]},Superlative:{isA:["Adjective"],notA:["Comparative"]},NumberRange:{},Adverb:{notA:["Noun","Verb","Adjective","Value"]},Date:{notA:["Verb","Adverb","Preposition","Adjective"]},Month:{isA:["Date","Singular"],notA:["Year","WeekDay","Time"]},WeekDay:{isA:["Date","Noun"]},Timezone:{isA:["Date","Noun"],notA:["Adjective","ProperNoun"]},Time:{isA:["Date"],notA:["AtMention"]},Determiner:{notA:Ot},Conjunction:{notA:Ot},Preposition:{notA:Ot},QuestionWord:{notA:["Determiner"]},Currency:{isA:["Noun"]},Expression:{notA:["Noun","Adjective","Verb","Adverb"]},Abbreviation:{},Url:{notA:["HashTag","PhoneNumber","Verb","Adjective","Value","AtMention","Email"]},PhoneNumber:{notA:["HashTag","Verb","Adjective","Value","AtMention","Email"]},HashTag:{},AtMention:{isA:["Noun"],notA:["HashTag","Verb","Adjective","Value","Email"]},Emoji:{notA:["HashTag","Verb","Adjective","Value","AtMention"]},Emoticon:{notA:["HashTag","Verb","Adjective","Value","AtMention"]},Email:{notA:["HashTag","Verb","Adjective","Value","AtMention"]},Acronym:{notA:["Plural","RomanNumeral"]},Negative:{notA:["Noun","Adjective","Value"]},Condition:{notA:["Verb","Adjective","Noun","Value"]}},Rt=St,Ut=function(e,t){Object.keys(e).forEach(r=>{t[r]=e[r]})};var Qt=(()=>{let e={};return Ut(_t,e),Ut(Kt,e),Ut(qt,e),Ut(Wt,e),e=Rt(e),e})();const Zt="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",Xt=Zt.split("").reduce((function(e,t,r){return e[t]=r,e}),{});var Yt=function(e){if(void 0!==Xt[e])return Xt[e];let t=0,r=1,a=36,n=1;for(;r<e.length;t+=a,r++,a*=36);for(let r=e.length-1;r>=0;r--,n*=36){let a=e.charCodeAt(r)-48;a>10&&(a-=7),t+=a*n}return t};const er=function(e,t,r){const a=Yt(t);return a<e.symCount?e.syms[a]:r+a+1-e.symCount};var tr=function(e){const t={nodes:e.split(";"),syms:[],symCount:0};return e.match(":")&&function(e){const t=new RegExp("([0-9A-Z]+):([0-9A-Z]+)");for(let r=0;r<e.nodes.length;r++){const a=t.exec(e.nodes[r]);if(!a){e.symCount=r;break}e.syms[Yt(a[1])]=Yt(a[2])}e.nodes=e.nodes.slice(e.symCount,e.nodes.length)}(t),function(e){const t=[],r=(a,n)=>{let i=e.nodes[a];"!"===i[0]&&(t.push(n),i=i.slice(1));const o=i.split(/([A-Z0-9,]+)/g);for(let i=0;i<o.length;i+=2){const s=o[i],l=o[i+1];if(!s)continue;const u=n+s;if(","===l||void 0===l){t.push(u);continue}const c=er(e,l,a);r(c,u)}};return r(0,""),t}(t)};const rr={Comparative:"true¦better",Superlative:"true¦earlier",PresentTense:"true¦is,sounds",Value:"true¦a few",Noun:"true¦a5b4c2f1here,ie,lit,m0no doubt,pd,tce;a,d;t,y;a,ca,o0;l,rp;a,l;d,l,rc",Copula:"true¦a1is,w0;as,ere;m,re",PastTense:"true¦be3came,d2had,lied,meant,sa2taken,w0;as,e0;nt,re;id;en,gan",Condition:"true¦if,lest,unless",Preposition:"true¦'o,-,aLbIcHdGexcept,fFiDmidQnotwithstandiRoBpSqua,sAt6u3vi2w0;/o,hereNith0;!in,oR;a,s-a-vis;n1p0;!on;like,til;h0ill,owards;an,r0;ough0u;!oJ;ans,ince,o that;',f0n2ut;!f;f,n0;!to;or,rom;espite,own,u3;hez,irca;ar1e0oAy;sides,tween;ri6;',bo7cross,ft6lo5m3propos,round,s1t0;!op;! long 0;as;id0ong0;!st;ng;er;ut",Gerund:"true¦accord0be0develop0go0result0stain0;ing",Negative:"true¦n0;ever,o0;!n,t",QuestionWord:"true¦how3wh0;at,e1ich,o0y;!m,se;n,re; come,'s",Plural:"true¦records",Conjunction:"true¦&,aFbBcuz,how9in caEno8o7p5supposing,t2v1wh0yet;eth9ile;ers4s;h0o;eref9o0;!uC;l0rovided that;us;r,therwi6; matt1r;!ev0;er;e0ut;cau1f0;ore;se;lthou1nd,s 0;far as,if;gh",Abbreviation:"true¦a0Jb0Gc0Ad08e05f02g01h00iYjWkanVlTmNnKoJpFque,rDs8t6u5v2w0;is0r,y0B;!c;a,b,e1i0ol,s,t;tro,vo;r,t;niv,safa,t;ce,e0;l,mp,nn,x;ask,e2fc,gt,i1q,r,s,t,u0;pt,rg;r,tu;c,nJp0;!t;b,d,e0;pGs,v;a,d,ennNhd,l,p,r1s0vt;!eud;ef,o0;b,f,n;ct,kla,nt;e0ov;b0e;!r;a4d,essrs,i1lle,me,r7s0t;!tr;n1s0;c,ter;!n;!j,r,sc;at,it,lb,ng,t0;!d;!s;an,d,r,u0;l,n;a,da,e,n0;c,f;on,wy;a,en,ov;e1ig,l0m,r,t,y;!a;b,m;a,g,ng,s1tc,x0;!p;p,q,t;ak,e0ist,r;c,f,pt,t;a3ca,l,m2o0pl,res,yn;!l0m1nn,rp;!o;dr;!l0pt;!if;a,c,l1r0;ig,os;!dg,vd;d4l3p2r1ss0tty,ug,ve;n,t;c,iz;prox,r,t;!ta;!j,m,v",Pronoun:"true¦'em,elle,h4i3me,ourselves,she5th1us,we,you0;!rself;e0ou;m,y;!l,t;e0im;!'s",Singular:"true¦0:16;1:13;2:19;a16b0Tc0Kd0De0Af05g00hWiVjel0kitty,lTmPnOoNpHquestionGrEs9t6u4w3;ay,om03;nc10s 3;doll0Lst0N; rex,a4h3ic,ragedy,v show;ere,i2;l0x return;i6ky,omeoNt3uper bowl,yst15;ep4ri2u3;de0Yff;faTmoT;st1ze;al0i2o3;om,se;! mark;a7i1la6r4u3;dQrpoI;e3ie0Hobl0V;roga00ss releaG;te,y1;rt,te0N;bjWceJthers,verview;othi2umb1;a5ee08o3;del,m3nopo0rni2th1;!my;n,yf0;i3unch;ne;ci2nsect;ead start,o3uman right;l0me4u3;se;! run;adf0entlem6irl02laci1od,rand4u3;l0y; slam,fa3mo3;th1;an;a6ella,ly,ol0r4un3;di2;ee market,iWo3;nti1sP;mi0th1;conomy,gg,ner7ven4x3;ampTecu9;i2t;ad8e5inn1o3ragonf0ude;cumentGg3i0l0or;gy;ath,t3;ec3;tive;!dy;a9eili2h7i5o3redit card;ttage,u3;ri1sin;ty,vil w3;ar;andeli1ocol3;ate;n3rF;ary;aCel0lesJo8r5u3;n3tterf0;ti2;eakfa4o3;!th1;st;dy,tt5y3;!fri3;end;le;nki2r3;ri1;er;d5l0noma0u3;nt;ly; homin5verti3;si2;ng;em",FemaleName:"true¦0:J3;1:J7;2:IG;3:IF;4:IX;5:IK;6:JO;7:H0;8:JG;9:JK;A:HN;B:HY;C:IT;D:IP;E:JD;F:HC;G:I0;aGRbFLcDPdCYeBOfB4gADh9Ti9Gj8Gk7Gl60m49n3No3Jp37qu36r2Ds16t0Eu0Cv02wVxiTyOzH;aLeIineb,oHsof2;e3Uf2la,ra;h3iKlIna,ynH;ab,ep;da,ma;da,h3iHra;nab;aKeJi0Fol5BuIvH;etAonDO;i0na;le0sen2;el,gm3Jn,rGJs8W;aoHme0nyi;m62yAE;aMendDYhiDFiH;dele8lJnH;if48niHo0;e,f47;a,helmi0lHma;a,ow;ka0nB;aNeKiHusa5;cIktoriBMlAole7viH;anC3enJ0;kF9tor2;da,lA9nus,rHs0;a,nHoniH4;a,iFQ;leHnesH4;nIHrH;i1y;g8rHxH5;su5te;aYeUhRiNoLrIuHy3;i,la;acIZiHu0L;c2na,sH;hBPta;nHr0H;iBNya;aJffaEOnHs6;a,gtiH;ng;!nFQra;aIeHomasi0;a,l9Po8Ares1;l2ndolwethu;g9Go88rIssH;!a,ie;eHi,ri9;sa,za;bPlNmLnJrIs6tHwa0;ia0um;a63yn;iHya;a,ka,s6;arB6e3iHmEDra;!ka;a,iH;a,t6;at6it6;a0Fcarlet3We0BhXiTkye,neza0oRtNuIyH;bIBlvi1;e,ha,mayIEni7sIzH;an3MetAie,y;anHi9;!a,e,nH;aDe;aJeH;fHl5GphH;an4;cHZr5;b2fiA8m0OnHphi1;d3ia,ja,ya;er3lJmon1nIobh8PtH;a,i;dy;lEPv2;aMeIirHo0risF7y5;a,lDK;ba,e0i5lJrH;iHrDOyl;!d8Hfa;ia,lDX;hd,iMki3nJrIu0w0yH;la,ma,na;i,le8on,ron;aIda,ia,nHon;a,on;!ya;k6mH;!aa;lJrItaye81vH;da,inj;e0ife;en1i0ma;anA5bNd3Nh1RiBkMlLmJndIrHs6vannaD;aDi0;ra,y;aHi3;nt6ra;lDKma,ome;ee0in8Ru3;in1ri0;a05e00hYiVoIuH;by,thDH;bScRghQl2KnPsJwIxH;anAXie,y;an,e0;aIeHie,lE; merBLann9ll1marDBt7;!lHnn1;iHyn;e,nH;a,d9K;da,i,na;ayy8D;hel62io;bDKer7yn;a,cIkHmas,n9Fta,ya;ki,o;helGki;ea,iannGDoH;da,n1K;an0bJem9Agi0iInHta,y0;a88ee;han83na;a,eH;cEAkaD;bi0chIe,i0mo0nHquEKvCy0;di,ia;aEIelHiB;!e,le;een4ia0;aNeMhKipaluk,oJrHute66;iHudenCQ;scil3LyamvaB;lly,rt2;ilome0oebe,ylH;is,lis;arl,ggy,nelope,r5t3;ige,m0TnKo5rvaDGtIulH;a,etAin1;ricHsy,tBY;a,e,ia;do3i06;ctav2dIfCZis6lHphCZumC3yunbileg;a,ga,iv2;eHvAC;l2tA;aWeUiMoIurHy5;!ay,ul;a,eJor,rIuH;f,r;aDeCma;ll1mi;aNcLhariBOkKlaJna,sHta,vi;anHha;ur;!y;a,iDTki;hoGk9VolH;a,eDJ;!mh;hir,lHna,risFsreC;!a,lBT;asuLdKh2i6CnJomi9rgEPtHzanin zah3;aHhal4;li1s6;cy,etA;a,e8iEV;nngu30;a09ckenz4e01iMoJrignayani,uriDDyH;a,rH;a,lNna,tG;bi0i3llBInH;a,iH;ca,ka,qD3;a,cTkaSlNmi,nLrItzi,yH;ar;aIiam,lH;anEO;!l,nB;dy,eHh,n4;nhGrva;aKdJiCPlH;iHy;cent,e;red;!gros;!e5;ae5hH;ae5el3Z;ag5EgNi,lKrH;edi79iIjem,on,yH;em,l;em,sF;an4iHliF;nHsCE;a,da;!an,han;b0DcASd0Be,g09ha,i08ja,l06n04rLsoum60tKuIv82x9IyHz4;a,bell,ra,soB9;de,rH;a,eC;h8Fild1t4;a,cYgUiKjor4l7Sn4s6tJwa,yH;!aHbe6Wja8lAE;m,nBH;a,ha,in1;!aJbCBeIja,lEna,sHt64;!a,ol,sa;!l1H;! Jh,mInH;!a,e,n1;!awit,i;aliAHcJeduarBfernIjHlui5Y;o6Ful2;anB;ecil2la3;arJeIie,oHr44ueriA;!t;!ry;et42i37;el4Ui76y;dHon,ue5;akran7y;ak,en,iHk,lo3O;a,ka,nB;a,re,s4te;daHg4;!l3A;alEd4elHge,isDBon0;ei8in1yn;el,le;a0Ne0CiYoQuLyH;d2la,nH;!a,dIeBGnHsCL;!a,eBF;a,sCJ;aCWcJel0PiFlIna,pHz;e,i7;a,u,wa;iHy;a0Se,ja,l2JnB;is,l1SrJttIuHvel4;el5is1;e,ie;aKeIi9na,rH;a86i9;lHn1t7;ei;!in1;aSbb9CdRepa,lMnJsIv2zH;!a,be5LetAz4;a,etA;!a,dH;a,sHy;ay,ey,i,y;a,iJja,lHy;iHy;aA0e;!aH;!n5F;ia,ya;!nH;!a,ne;aPda,e0iNjYla,nMoKsJtHx4y5;iHt4;c2t2;e2LlCG;la,nHra;a,ie,o3;a,or1;a,gh,laH;!ni;!h,nH;a,d3e,n5P;cOdon97iNkes6mi9Ana,rMtJurIvHxmi,y5;ern1in2;a,e54ie,yn;as6iIoH;nya,ya;fa,s6;a,isF;a,la;ey,ie,y;a04eZhXiOlAKoNrJyH;lHra;a,ee,ie;istHy6D;a,en,iIyH;!na;!e,n59;nul,ri,urtnB0;aOerNlAZmJrHzzy;a,stH;en,in;!berlImernH;aq;eHi,y;e,y;a,stC;!na,ra;aHei3ongordzol;dij1w5;el7QiKjsi,lJnIrH;a,i,ri;d3na,za;ey,i,lBDs4y;ra,s6;bi7cAJdiat7IeB2iRlQmPnyakuma19rNss6KtKvi7yH;!e,lH;a,eH;e,i8L;a6DeIhHi4NlEri0y;ar6Ber6Bie,leCrB2y;!lyn8Gri0;a,en,iHl5Soli0yn;!ma,n3VsF;a5il1;ei8Ei,l4;a,tl6L;a07eYiVoNuH;anLdKliHst63;a8HeHsF;!n8tH;!a,te;e5Ji3Jy;a,i7;!anNcelEd6RelGhan7RlLni,sIva0yH;a,ce;eHie;fHlEph5U;a,in1;eHie;en,n1;!a,e,n41;lHng;!i1ClH;!i1B;anMle0nJrIsH;i8Csi8C;i,ri;!a,elGif2CnH;a,etAiHy;!e,f2A;a,e8EiInH;a,e8DiH;e,n1;cMd1mi,nIque4Xsmin3Ovie3y8zH;min9;a9eIiH;ce,e,n1s;!lHsFt0F;e,le;inIk4lEquelH;in1yn;da,ta;lRmPnOo0rNsIvaHzaro;!a0lu,na;aJiIlaHob84;!n9N;do3;!belHdo3;!a,e,l39;a77en1i0ma;a,di3es,gr6Yji;a8elBogH;en1;a,e8iHo0se;a0na;aSeOiJoHusFyacin2B;da,ll4rten23snH;a,i9Q;lImaH;ri;aIdHlaI;a,egard;ry;ath1CiJlInriet7rmi8sH;sa,t1B;en2Sga,mi;di;bi2Dil8IlNnMrJsItHwa,yl8Iz7H;i5St4;n5Yti;iHmo51ri52;etH;!te;aDnaD;a,ey,l4;a03eXiSlQoOrKunJwH;enHyne1Q;!dolE;ay,el;acIetHiselB;a,chC;e,ieH;!la;ld1AogooH;sh;adys,enHor2yn2H;a,da,na;aKgi,lIna,ov89selHta;a,e,le;da,liH;an;!n0;mLnJorgIrH;ald3Pi,m3Ctru8B;etAi4W;a,eHna;s26vieve;ma;bIil,le,mHrnet,yG;al5Ni5;i5FrielH;a,l1;aVeSiRloOoz2rH;anJeIiH;da,eB;da,ja;!cH;esIiHoi0O;n1s61;!ca;!rH;a,encH;e,ia;en,o0;lIn0rnH;!anB;ec2ic2;jr,n7rKtHy9;emIiHma,ouma7;ha,ma,n;eh;ah,iBrah,za0;cr4Nd0Ne0Mi0Lk7l04mWn4YrTsNtMuLvH;aJelIiH;!e,ta;in0Gyn;!ngel2S;geni1la,ni45;h5Sta;mLperanKtH;eIhHrel5;er;l30r9;za;a,eralB;iHma,nest2Jyn;cHka,n;a,ka;a,eMiJmH;aHie,y;!li8;lHn1;ee,iHy;a,e,ja;lHrald;da,y;aWeUiNlMma,no3oKsJvH;a,iH;na,ra;a,ie;iHuiH;se;a,en,ie,y;a0c2da,f,nMsJzaH;!betHve7;e,h;aHe,ka;!beH;th;!a,or;anor,nH;!a;!in1na;leCs6;vi;eIiHna,wi0;e,th;l,n;aYeMh2iLjeneKoHul30;lor5Tminiq4In3FrHtt4;a,eCis,la,othHthy;ea,y;ba;an0AnaDon8x4ya;anQbPde,eOiMja,lJmetr2nHsir5K;a,iH;ce,se;a,iIla,orHphi8;es,is;a,l6D;dHrdH;re;!d5Cna;!b2HoraDra;a,d3nH;!a,e;hl2i0l0HmNnLphn1rIvi1XyH;le,na;a,by,cIia,lH;a,en1;ey,ie;a,etAiH;!ca,el1Cka,z;arHia;is;a0Se0Oh05i03lVoKrIynH;di,th2;istHy05;al,i0;lPnMrIurH;tn1E;aJd2NiHn2Nri8;!nH;a,e,n1;!l1X;cepci59n4sH;tanHuelo;ce,za;eHleC;en,tA;aJeoIotH;il51;!pat3;ir9rJudH;etAiH;a,ne;a,e,iH;ce,sZ;a3er3ndH;i,y;aReNloe,rH;isJyH;stH;al;sy,tH;a1Ren,iHy;!an1e,n1;deJlseIrH;!i9yl;a,y;li8;nMrH;isKlImH;ai8;a,eHotA;n1tA;!sa;d3elGtH;al,elG;cIlH;esAi44;el2ilH;e,ia,y;itlZlYmilXndWrOsMtHy5;aKeJhHri0;erHleCrEy;in1;ri0;li0ri0;a33sH;a32ie;a,iNlLmeJolIrH;ie,ol;!e,in1yn;lHn;!a,la;a,eHie,o7y;ne,y;na,sF;a0Hi0H;a,e,l1;is7l4;in,yn;a0Ie02iZlXoUrH;andSeQiJoIyH;an0nn;nwEok9;an3DdgLg0XtH;n2XtH;!aInH;ey,i,y;ny;etH;!t9;an0e,nH;da,na;i9y;bbi9glarIlo05nH;i7n4;ka;ancHossom,ythe;a,he;an17lja0nHsm3I;i7tH;ou;aUcky,linTni7rPssOtJulaDvH;!erlH;ey,y;hJsy,tH;e,iHy9;e,na;!anH;ie,y;!ie;nHt6yl;adIiH;ce;etAi8;ay,da;!triH;ce,z;rbJyaH;rmH;aa;a3ie,o3ra;a2Sb2Md23g1Zi1Qj5l16m0Xn09oi,r04sUtTuPvOwa,yIzH;ra,u0;aKes6gJlIseH;!l;in;un;!nH;a,na;a,i2Ir2J;drJgus1RrIsteH;ja;el2;a,ey,i,y;aahua,he0;hIi2Gja,mi7s2DtrH;id;aMlIraqHt21;at;eIi9yH;!n;e,iHy;gh;!nH;ti;iJleIo6pi7;ta;en,n1tA;aHelG;!n1J;a00dje5eYgUiSjQnJohito,toHya;inetAnH;el5ia;!aKeIiHmJ;e,ka;!mHtA;ar4;!belIliFmU;sa;!le;a,eliH;ca;ka,sHta;a,sa;elHie;a,iH;a,ca,n1qH;ue;!tA;te;! JbImHstasiNya;ar2;el;cla3jul2pau5;aLberKeliJiHy;e,l2naH;!ta;a,ja;!ly;hGiIl2nB;da;a,ra;le;aWba,ePiMlKma,thJyH;a,c2sH;a,on,sa;ea;iHys0N;e,s0M;a,cIn1sHza;a,e,ha,on,sa;e,ia,ja;c2is6jaKksaKna,sJxH;aHia;!nd3;ia,saH;nd3;ra;ia;i0nIyH;ah,na;a,is,naDoud;la;c6da,leCmNnLsH;haDlH;inHyY;g,n;!h;a,o,slH;ey;ee;en;at6g4nIusH;ti0;es;ie;aWdiTelMrH;eJiH;anMenH;a,e,ne;an0;na;!aLeKiIyH;nn;a,n1;a,e;!ne;!iH;de;e,lEsH;on;yn;!lH;i8yn;ne;aKbIiHrL;!gaK;ey,i9y;!e;gaH;il;dKliyJradhIs6;ha;ya;ah;a,ya",Actor:"true¦aJbGcFdCengineIfAgardenIh9instructPjournalLlawyIm8nurse,opeOp5r3s1t0;echnCherapK;ailNcientJecretary,oldiGu0;pervKrgeon;e0oofE;ceptionGsearC;hotographClumbColi1r0sychologF;actitionBogrammB;cem6t5;echanic,inist9us4;airdress8ousekeep8;arm7ire0;fight6m2;eputy,iet0;ici0;an;arpent2lerk;ricklay1ut0;ch0;er;ccoun6d2ge7r0ssis6ttenda7;chitect,t0;ist;minist1v0;is1;rat0;or;ta0;nt",Honorific:"true¦a01bYcQdPeOfiJgIhon,jr,king,lHmCoffic00p7queen,r3s0taoiseach,vice6;e1fc,gt,ir,r,u0;ltRpt,rg;cond liInBrgeaJ;abbi,e0;ar1p9s,v0;!erend; admirX;astOhd,r0vt;esideDi1of0;!essM;me mini4nce0;!ss;a3essrs,i2lle,me,r1s0;!tr;!s;stK;gistrate,j,r6yF;i3lb,t;en,ov;eld mar3rst l0;ady,i0;eutena0;nt;shG;sq,xcellency;et,oct6r,utchess;apt6hance4mdr,o0pl;lonel,m2ngress0unci3;m0wom0;an;dr,mand5;ll0;or;!ain;ldg,rig0;!adi0;er;d0sst,tty,yatullah;j,m0v;!ir0;al",SportsTeam:"true¦0:1A;1:1H;2:1G;a1Eb16c0Td0Kfc dallas,g0Ihouston 0Hindiana0Gjacksonville jagua0k0El0Bm01newToQpJqueens parkIreal salt lake,sAt5utah jazz,vancouver whitecaps,w3yW;ashington 3est ham0Rh10;natio1Oredski2wizar0W;ampa bay 6e5o3;ronto 3ttenham hotspur;blue ja0Mrapto0;nnessee tita2xasC;buccanee0ra0K;a7eattle 5heffield0Kporting kansas0Wt3;. louis 3oke0V;c1Frams;marine0s3;eah15ounG;cramento Rn 3;antonio spu0diego 3francisco gJjose earthquak1;char08paA; ran07;a8h5ittsburgh 4ortland t3;imbe0rail blaze0;pirat1steele0;il3oenix su2;adelphia 3li1;eagl1philNunE;dr1;akland 3klahoma city thunder,rlando magic;athle0Mrai3;de0; 3castle01;england 7orleans 6york 3;city fc,g4je0FknXme0Fred bul0Yy3;anke1;ian0D;pelica2sain0C;patrio0Brevolut3;ion;anchester Be9i3ontreal impact;ami 7lwaukee b6nnesota 3;t4u0Fvi3;kings;imberwolv1wi2;rewe0uc0K;dolphi2heat,marli2;mphis grizz3ts;li1;cXu08;a4eicesterVos angeles 3;clippe0dodDla9; galaxy,ke0;ansas city 3nE;chiefs,roya0E; pace0polis colU;astr06dynamo,rockeTtexa2;olden state warrio0reen bay pac3;ke0;.c.Aallas 7e3i05od5;nver 5troit 3;lio2pisto2ti3;ge0;broncZnuggeM;cowbo4maver3;ic00;ys; uQ;arCelKh8incinnati 6leveland 5ol3;orado r3umbus crew sc;api5ocki1;brow2cavalie0india2;bengaWre3;ds;arlotte horAicago 3;b4cubs,fire,wh3;iteB;ea0ulR;diff3olina panthe0; c3;ity;altimore 9lackburn rove0oston 5rooklyn 3uffalo bilN;ne3;ts;cel4red3; sox;tics;rs;oriol1rave2;rizona Ast8tlanta 3;brav1falco2h4u3;nited;aw9;ns;es;on villa,r3;os;c5di3;amondbac3;ks;ardi3;na3;ls",Uncountable:"true¦0:1J;a1Qb1Ic19d16e0Zf0Tg0Mh0Hi0Dj0Cknowled1Pl07mXnWoVpRrMsBt6vi5w1;a3ea0Ai2oo1;d,l;ldlife,ne;rmth,t0;neg16ol0Btae;e4h3oothpaste,r1una;affSou1;ble,sers,t;ermod1Lund0;a,nnis;a9cene09eri0Wh8il7kittl0Wnow,o6p4t2u1;g0Znshi0P;ati1Ke1;am,el;ace1De1;ci0Red;ap,cc0;k,v0;eep,ingl0O;d0Cfe17l1nd,tish;m10t;a4e2ic1;e,ke0L;c1laxa0Hsearch;ogni0Grea0G;bi0Hin;aOe3hys17last8o1ress03;l1rk,w0;it15y9;a11trY;bstetr13il,xygen;ational securi0Vews;a8e6ilk,o3u1;mps,s1;ic;n1o0G;ey,o1;gamy;a1chan0V;sl03t;chine1il,themat0T; learn09ry;aught0e3i2ogi0Qu1;ck,g0G;ce,ghtn06ngui0OteratL;a1isK;th0;ewel8usti0J;ce,mp1nformaStself;a1ortan0H;ti1;en0F;a4isto3o1;ck1mework,n1spitali09;ey;ry;ir,libut,ppiB;ene4o2r1um,ymna0B;aAound;l1ssip;d,f; 1t08;editOpo1;ol;i5lour,o2urnit1;ure;od,rgive1uri0wl;ne1;ss;c7sh;conomZduca6lectr5n3quip4thZvery1;body,o1thF;ne;joy1tertain1;ment;iciNonU;tiG;ar2iabet1raugh2;es;ts;a8elcius,h4ivPl3o1urrency;al,ld w1nfusiBttB;ar;assMoth3;aos,e1;e2w1;ing;se;r5sh;a5eef,i2lood,owls,read,utt0;er;lliar2s1;on;ds;g1ss;ga1;ge;c6dvi5ero3ir2mnes1rt,thlet8;ty;craft;b5d1naut5;ynam4;ce;id,ou1;st1;ics",Infinitive:"true¦0:6S;1:76;2:5C;3:74;4:73;5:67;6:6F;7:6Y;8:6Q;9:72;A:70;B:5X;C:6X;D:6L;E:77;F:5B;a6Kb66c57d4De3Xf3Jg3Dh37i2Uj2Sk2Ql2Hm26n23o1Yp1Jr0Rs06tYuTvOwHyG;awn,e31ield;aJe1Zhist6iIoGre6D;nd0rG;k,ry;pe,sh,th0;lk,nHrGsh,tDve;n,raE;d0t;aJiHoG;te,w;eGsC;!w;l6Jry;nHpGr4se;gra4Pli41;dGi9lo5Zpub3Q;erGo;mi5Cw1I;aMeLhKig5SoJrHuGwi7;ne,rn;aGe0Mi5Uu7y;de,in,nsf0p,v5J;r2ZuD;ank,reatB;nd,st;ke pa53lk,rg1Qs9;aZcWeVhTi4Dkip,lSmRnee3Lo52pQtJuGwitD;bmCck,ff0gge7ppHrGspe5;ge,pri1rou4Zvi3;ly,o36;aLeKoJrHuG;dy,mb6;aFeGi3;ngthBss,tD;p,re;m,p;in,ke,r0Qy;la58oil,rink6;e1Zi6o3J;am,ip;a2iv0oG;ck,rtBut;arDem,le5n1r3tt6;aHo2rG;atDew;le,re;il,ve;a05eIisk,oHuG;in,le,sh;am,ll;a01cZdu8fYgXje5lUmTnt,pQquPsKtJvGwa5V;eGiew,o36;al,l,rG;se,t;aFi2u44;eJi7oItG;!o2rG;i5uc20;l3rt;mb6nt,r3;e7i2;air,eHlGo43r0K;a8y;at;aFemb0i3Zo3;aHeGi3y;a1nt;te,x;a5Dr0J;act1Yer,le5u1;a13ei3k5PoGyc6;gni2Cnci6rd;ch,li2Bs5N;i1nG;ge,k;aTerSiRlOoMrIuG;b21ll,mp,rGsh;cha1s4Q;ai1eIiEoG;cGdu8greAhibCmi1te7vi2W;eAlaim;di5pa2ss,veE;iEp,rtr46sGur;e,t;aHead,uG;g,n4;n,y;ck,le;fo34mCsi7;ck,iErt4Mss,u1;bJccur,ff0pera9utweIverGwe;co47lap,ta22u1wG;helm;igh;ser3taF;eHotG;e,i8;ed,gle5;aMeLiIoHuG;ltip3Grd0;nit13ve;nHrr12sreprG;eseE;d,g6us;asu2lt,n0Nr4;intaFna4rHtG;ch,t0;ch,kGry;et;aMeLiJoGu1C;aHck,oGve;k,sB;d,n;ft,g35ke,mCnk,st2YveG;!n;a2Fc0Et;b0Nck,uG;gh,nD;iGno34;ck,ll,ss;am,oFuG;d4mp;gno2mQnGss3H;cOdica9flu0MhNsKtIvG;eGol3;nt,st;erGrodu8;a5fe2;i7tG;aGru5;ll;abCibC;lu1Fr1D;agi24pG;lemeEo22ro3;aKeIi2oHuG;nt,rry;n02pe,st;aGlp;d,t;nd6ppBrm,te;aKloAove1PrIuG;arGeAi15;ant39d;aGip,ow,umb6;b,sp;in,th0ze;aReaQiOlMoJrHuncG;ti3J;acGeshB;tu2;cus,lHrG;ce,eca7m,s30;d,l24;a1ZoG;at,od,w;gu2lGni1Xt,x;e,l;r,tu2;il,stBvG;or;a15cho,le5mSnPstNvalua9xG;a0AcLerKi7pGte19;a18eHi2laFoGreA;rt,se;ct,riG;en8;ci1t;el,han4;abGima9;li1J;ab6couXdHfor8ga4han8j03riDsu2t0vG;isi2Vy;!u2;body,er4pG;hasiGow0;ze;a07eUiLoKrHuG;mp;aHeAiG;ft;g,in;d4ubt;ff0p,re5sHvG;iZor8;aKcHliGmiApl1Btingui14;ke;oGuA;uGv0;ra4;gr1YppG;ear,ro3;cOeNfLliv0ma0Fny,pKsHterG;mi0G;cribe,er3iHtrG;oy;gn,re;a0Be0Ai5osC;eGi0By;at,ct;m,pB;iIlHrG;ea1;a2i06;de;ma4n8rGte;e,kB;a0Ae09h06i9l04oJrG;aHeGoAu0Hy;a9dC;ck,ve;llZmSnHok,py,uGv0;gh,nt;cePdu5fMsKtIvG;eGin8;rt,y;aFin0VrG;a7ibu9ol;iGtitu9;d0st;iHoGroE;rm;gu2rm;rn;biLfoKmaJpG;a2laF;in;re;nd;rt;ne;ap1e5;aGip,o1;im,w;aHeG;at,ck,w;llen4n4r4se;a1nt0;ll,ncIrGt0u1;eGry;!en;el;aSePloOoMrIuG;lGry;ly;igHuG;sh;htB;en;a7mb,o7rrGth0un8;ow;ck;ar,lHnefCtrG;ay;ie3ong;ng,se;band0Jc0Bd06ffo05gr04id,l01mu1nYppTrQsKttGvoid,waC;acIeHra5;ct;m0Fnd;h,k;k,sG;eIiHocia9uG;me;gn,st;mb6rt;le;chHgGri3;ue;!i3;eaJlIroG;aDve;ch;aud,y;l,r;noun8sw0tG;icipa9;ce;lHt0;er;e4ow;ee;rd;aRdIju7mCoR;it;st;!reA;ss;cJhie3knowled4tiva9;te;ge;ve;eIouEu1;se;nt;pt;on",Unit:"true¦0:19;a14b12c0Od0Ne0Lf0Gg0Ch09in0Hjoule0k02l00mNnMoLpIqHsqCt7volts,w6y4z3°2µ1;g,s;c,f,n;b,e2;a0Nb,d0Dears old,o1;tt0H;att0b;able4b3d,e2on1sp;!ne0;a2r0D;!l,sp;spo04; ft,uare 1;c0Id0Hf3i0Fkilo0Jm1ya0E;e0Mil1;e0li0H;eet0o0D;t,uart0;ascals,e2i1ou0Pt;c0Mnt0;rcent,t02;hms,uYz;an0JewtT;/s,b,e9g,i3l,m2p1²,³;h,s;!²;!/h,cro5l1;e1li08;! pFs1²;! 1;anEpD;g06s0B;gQter1;! 2s1;! 1;per second;b,i00m,u1x;men0x0;b,elvin0g,ilo2m1nR;!/h,ph,²;byZgXmeter1;! p2s1;! p1;er1; hour;e1g,r0z;ct1rtz0;aXogQ;al2b,igAra1;in0m0;!l1;on0;a4emtPl2t1;²,³; oz,uid ou1;nce0;hrenheit0rad0;b,x1;abyH;eciCg,l,mA;arat0eAg,m9oulomb0u1;bic 1p0;c5d4fo3i2meAya1;rd0;nch0;ot0;eci2;enti1;me4;!²,³;lsius0nti1;g2li1me1;ter0;ram0;bl,y1;te0;c4tt1;os1;eco1;nd0;re0;!s",Organization:"true¦0:46;a3Ab2Qc2Ad21e1Xf1Tg1Lh1Gi1Dj19k17l13m0Sn0Go0Dp07qu06rZsStFuBv8w3y1;amaha,m0Xou1w0X;gov,tu2S;a3e1orld trade organizati41;lls fargo,st1;fie22inghou16;l1rner br3D;-m11gree31l street journ25m11;an halNeriz3Wisa,o1;dafo2Gl1;kswagLvo;bs,kip,n2ps,s1;a tod2Rps;es35i1;lev2Xted natio2Uv; mobi2Kaco bePd bMeAgi frida9h3im horto2Tmz,o1witt2W;shiba,y1;ota,s r Y;e 1in lizzy;b3carpen33daily ma2Xguess w2holli0rolling st1Ms1w2;mashing pumpki2Ouprem0;ho;ea1lack eyed pe3Fyrds;ch bo1tl0;ys;l2s1;co,la m12;efoni07us;a6e4ieme2Gnp,o2pice gir5ta1ubaru;rbucks,to2N;ny,undgard1;en;a2Rx pisto1;ls;few25insbu26msu1X;.e.m.,adiohead,b6e3oyal 1yan2X;b1dutch she4;ank;/max,aders dige1Ed 1vl32;bu1c1Uhot chili peppe2Klobst28;ll;c,s;ant2Vizno2F;an5bs,e3fiz24hilip morrBi2r1;emier27octer & gamb1Rudenti14;nk floyd,zza hut;psi28tro1uge08;br2Qchina,n2Q; 2ason1Xda2G;ld navy,pec,range juli2xf1;am;us;a9b8e5fl,h4i3o1sa,wa;kia,tre dame,vart1;is;ke,ntendo,ss0K;l,s;c,st1Etflix,w1; 1sweek;kids on the block,york08;a,c;nd1Us2t1;ional aca2Fo,we0Q;a,cYd0O;aAcdonald9e5i3lb,o1tv,yspace;b1Nnsanto,ody blu0t1;ley crue,or0O;crosoft,t1;as,subisO;dica3rcedes2talli1;ca;!-benz;id,re;'s,s;c's milk,tt13z1Y;'ore09a3e1g,ittle caesa1Ktd;novo,x1;is,mark; pres5-z-boy,bour party;atv,fc,kk,m1od1K;art;iffy lu0Lo3pmorgan1sa;! cha1;se;hnson & johns1Sy d1R;bm,hop,n1tv;c,g,te1;l,rpol; & m,asbro,ewlett-packaTi3o1sbc,yundai;me dep1n1J;ot;tac1zbollah;hi;eneral 6hq,l5mb,o2reen d0Iu1;cci,ns n ros0;ldman sachs,o1;dye1g0B;ar;axo smith kliZencore;electr0Im1;oto0V;a3bi,da,edex,i1leetwood mac,oGrito-l0A;at,nancial1restoV; tim0;cebook,nnie mae;b06sa,u3xxon1; m1m1;ob0H;!rosceptics;aiml0Ae5isney,o3u1;nkin donuts,po0Wran dur1;an;j,w j1;on0;a,f leppa3ll,p2r spiegZstiny's chi1;ld;eche mode,t;rd;aEbc,hBi9nn,o3r1;aigsli5eedence clearwater reviv1ossra05;al;!ca c5l4m1o0Ast05;ca2p1;aq;st;dplMgate;ola;a,sco1tigroup;! systems;ev2i1;ck fil-a,na daily;r0Hy;dbury,pital o1rl's jr;ne;aGbc,eCfAl6mw,ni,o2p,r1;exiteeWos;ei3mbardiJston 1;glo1pizza;be;ng;ack & deckFo2ue c1;roX;ckbuster video,omingda1;le; g1g1;oodriN;cht3e ge0n & jer2rkshire hathaw1;ay;ryH;el;nana republ3s1xt5y5;f,kin robbi1;ns;ic;bXcSdidRerosmith,ig,lLmFnheuser-busEol,ppleAr7s3t&t,v2y1;er;is,on;hland2s1;n,ociated F; o1;il;by4g2m1;co;os; compu2bee1;'s;te1;rs;ch;c,d,erican3t1;!r1;ak; ex1;pre1;ss; 4catel2t1;air;!-luce1;nt;jazeera,qae1;da;as;/dc,a3er,t1;ivisi1;on;demy of scienc0;es;ba,c",Demonym:"true¦0:16;1:13;a0Wb0Nc0Cd0Ae09f07g04h02iYjVkTlPmLnIomHpDqatari,rBs7t5u4v3wel0Rz2;am0Fimbabwe0;enezuel0ietnam0H;g9krai1;aiwThai,rinida0Iu2;ni0Qrkmen;a4cot0Ke3ingapoOlovak,oma0Tpa05udRw2y0X;edi0Kiss;negal0Br08;mo0uU;o6us0Lw2;and0;a3eru0Hhilipp0Po2;li0Ertugu06;kist3lesti1na2raguay0;ma1;ani;amiZi2orweP;caragu0geri2;an,en;a3ex0Mo2;ngo0Erocc0;cedo1la2;gasy,y08;a4eb9i2;b2thua1;e0Dy0;o,t02;azakh,eny0o2uwaiti;re0;a2orda1;ma0Bp2;anN;celandic,nd4r2sraeli,ta02vo06;a2iT;ni0qi;i0oneV;aiDin2ondur0unN;di;amDe2hanai0reek,uatemal0;or2rm0;gi0;i2ren7;lipino,n4;cuadoVgyp6ngliJsto1thiopi0urope0;a2ominXut4;niH;a9h6o4roa3ub0ze2;ch;ti0;lom2ngol5;bi0;a6i2;le0n2;ese;lifor1m2na3;bo2eroo1;di0;angladeshi,el8o6r3ul2;gaG;aziBi2;ti2;sh;li2s1;vi0;aru2gi0;si0;fAl7merBngol0r5si0us2;sie,tr2;a2i0;li0;gent2me1;ine;ba1ge2;ri0;ni0;gh0r2;ic0;an",Possessive:"true¦anyAh5its,m3noCo1sometBthe0yo1;ir1mselves;ur0;!s;i8y0;!se4;er1i0;mse2s;!s0;!e0;lf;o1t0;hing;ne",Currency:"true¦$,aud,bScQdLeurKfJgbp,hkd,iIjpy,kGlEp8r7s3usd,x2y1z0¢,£,¥,ден,лв,руб,฿,₡,₨,€,₭,﷼;lotySł;en,uanR;af,of;h0t5;e0il5;k0q0;elM;iel,oubleLp,upeeL;e2ound st0;er0;lingI;n0soH;ceGn0;ies,y;e0i8;i,mpi7;n,r0wanzaCyatC;!onaBw;ls,nr;ori7ranc9;!o8;en3i2kk,o0;b0ll2;ra5;me4n0rham4;ar3;ad,e0ny;nt1;aht,itcoin0;!s",City:"true¦0:73;1:61;2:6G;3:5U;4:5R;a68b54c4Id4Ae46f3Yg3Jh38i2Zj2Uk2Dl22m1Kn19o16p0Uq0Sr0Ls01tPuOvLwDxiBy9z5;a7h5i4Muri4O;a5e5ongsh0;ng3J;greb,nzib5G;ang2e5okoha3Uunfu;katerin3Jrev0;a5n0O;m5Hn;arsBeAi6roclBu5;h0xi,zh5P;c7n5;d5nipeg,terth4;hoek,s1K;hi5Zkl3C;l63xford;aw;a6ern2i5ladivost5Molgogr6K;en3lni6R;lenc6Dncouv2Yr3ughn;lan bat1Drumqi,trecht;aDbilisi,eCheBi9o8r7u5;l21n63r5;in,ku;ipoli,ondh62;kyo,m34ron1QulouS;an5jua3l2Zmisoa6Era3;j4Xshui; hag65ssaloni2L;gucigal28hr0l av1W;briz,i6llinn,mpe5Ang5rtu,shk2X;i2Msh0;an,chu1n0p2Iyu0;aEeDh8kopje,owe1It7u5ydney;ra5zh51;ba0Jt;aten is59ockholm,rasbou6Auttga31;an8e6i5;jiazhua1llo1m60y0;f54n5;ya1zh4L;gh3Ot4U;att4Ao1Yv49;cramen18int DlBn5o paulo,ppo3Wrajevo; 7aa,t5;a 5ia3Io domin3I;a3fe,m1O;antonCdie3Gfrancisco,j5ped3Ssalv8;o5u0;se;em,v5z2B;ad0I;lou59peters29;aAe9i7o5;me,sar5t5A;io;ga,o5yadh;! de janei3I;cife,ykjavik;b4Uip4lei2Mnc2Swalpindi;ingdao,u5;ez2i0Q;aEeDhCiBo8r7u6yong5;ya1;eb5Aya1;ag54etor53;rt5zn0; 5la4Fo;au prin0Nelizabe29sa05;ls3Srae5Ctts2B;iladelph4Ynom pe1Doenix;r26tah tik3I;ler00naji,r4Pt5;na,r36;ak47des0Lm1Rr6s5ttawa;a3Ylo;an,d07;a8ew6i5ovosibir1Oyc;ng2Hs; 5cast39;del27orlea46taip16york;g8iro4Xn5pl2Zshv36v0;ch6ji1t5;es,o1;a1o1;a6o5p4;ya;no,sa0Y;aFeCi9o6u5;mb2Cni28sc40;gadishu,nt6s5;c17ul;evideo,re31;ami,l6n18s5;kolc,sissauga;an,waukee;cca,d5lbour2Pmph41;an,ell5i3;in,ín;cau,drAkass2Tl9n8r5shh4A;aca6ib5rakesh,se2N;or;i1Ty;a4EchEdal12i47;mo;id;aCeiAi8o6u5vRy2;anLckn0Rdhia3;n5s angel28;d2g bea1O;brev2De3Kma5nz,sb2verpo2A;!ss29;c5pzig;est0C; p6g5ho2Yn0Gusan27;os;az,la35;aHharFiClaipeBo9rak0Hu7y5;iv,o5;to;ala lump4n5;mi1sh0;be,hi0Llka2Zpavog4si5wlo2;ce;da;ev,n5rkuk;gSsha5;sa;k5toum;iv;bIdu3llakuric0Tmpa3Gn6ohsiu1ra5un1Lwaguc0T;c0Sj;d5o,p4;ah1Vy;a7e6i5ohannesZ;l1Xn0;dd37rusalem;ip4k5;ar2J;bad0mph1QnBrkutYs8ta01z5̇zm7;m6tapala5;pa;ir;fah0l6tanb5;ul;am2Zi2I;che2d5;ianap2Lo21;aBe8o5yder2W; chi mi6ms,nolulu,u5;st2;nh;f6lsin5rakli2;ki;ei;ifa,lifax,m7n5rb1Dva3;gAnov5oi;er;bu2Wilt2;aFdanEenDhCiPlasgBo9raz,u5;a5jr21;dal6ng5yaquil;zh1H;aja2Lupe;ld coa18then5;bu2P;ow;ent;e0Toa;sk;lw7n5za;dhi5gt1C;nag0S;ay;aisal26es,o8r6ukuya5;ma;ankfu5esno;rt;rt5sh0; wor6ale5;za;th;d5indhov0Nl paso;in5mont2;bur5;gh;aAe8ha0Visp4o7resd0Ju5;b5esseldorf,rb0shanbe;ai,l0G;ha,nggu0rtmu11;hradRl5troit;hi;donghHe5k08li0masc1Xr es sala1HugavpiY;gu,je2;aKebu,hAo5raio03uriti1P;lo7n6penhag0Ar5;do1Nk;akLst0V;gVm5;bo;aBen8i6ongqi1ristchur5;ch;ang m7ca5ttago1;go;g6n5;ai;du,zho1;n5ttogr12;digarh,g5;ch8sha,zh06;i9lga8mayenJn6pe town,r5;acCdiff;ber18c5;un;ry;ro;aUeMhJirmingh0ToIr9u5;chareRdapeRenos air7r5s0tu0;g5sa;as;es;a9is6usse5;ls;ba6t5;ol;ne;sil0Mtisla7zzav5;il5;le;va;goZst2;op6ubaneshw5;ar;al;iBl9ng8r5;g6l5n;in;en;aluru,hazi;fa5grade,o horizonte;st;ji1rut;ghd0BkGnAot9r7s6yan n4;ur;el,r07;celo3ranquil09;na;ou;du1g6ja lu5;ka;alo6k5;ok;re;ng;ers5u;field;a04b01cc00ddis abaZgartaYhmedWizawl,lQmNnHqaZrEsBt7uck5;la5;nd;he7l5;an5;ta;ns;h5unci2;dod,gab5;at;li5;ngt2;on;a6chora5kaNtwerp;ge;h7p5;ol5;is;eim;aravati,m0s5;terd5;am; 8buquerq7e5giers,maty;ppo,xandr5;ia;ue;basrah al qadim5mawsil al jadid5;ah;ab5;ad;la;ba;ra;idj0u dha5;bi;an;lbo6rh5;us;rg",Country:"true¦0:39;1:2M;a2Xb2Ec22d1Ye1Sf1Mg1Ch1Ai14j12k0Zl0Um0Gn05om3DpZqat1KrXsKtCu6v4wal3yemTz2;a25imbabwe;es,lis and futu2Y;a2enezue32ietnam;nuatu,tican city;.5gTkraiZnited 3ruXs2zbeE;a,sr;arab emirat0Kkingdom,states2;! of am2Y;k.,s.2; 28a.;a7haBimor-les0Bo6rinidad4u2;nis0rk2valu;ey,me2Ys and caic1U; and 2-2;toba1K;go,kel0Znga;iw2Wji2nz2S;ki2U;aCcotl1eBi8lov7o5pa2Cri lanka,u4w2yr0;az2ed9itzerl1;il1;d2Rriname;lomon1Wmal0uth 2;afr2JkLsud2P;ak0en0;erra leoEn2;gapo1Xt maart2;en;negKrb0ychellY;int 2moa,n marino,udi arab0;hele25luc0mart20;epublic of ir0Dom2Duss0w2;an26;a3eHhilippinTitcairn1Lo2uerto riM;l1rtugE;ki2Cl3nama,pua new0Ura2;gu6;au,esti2;ne;aAe8i6or2;folk1Hth3w2;ay; k2ern mariana1C;or0N;caragua,ger2ue;!ia;p2ther19w zeal1;al;mib0u2;ru;a6exi5icro0Ao2yanm05;ldova,n2roc4zamb9;a3gol0t2;enegro,serrat;co;c9dagasc00l6r4urit3yot2;te;an0i15;shall0Wtin2;ique;a3div2i,ta;es;wi,ys0;ao,ed01;a5e4i2uxembourg;b2echtenste11thu1F;er0ya;ban0Hsotho;os,tv0;azakh1Ee3iriba03o2uwait,yrgyz1E;rWsovo;eling0Jnya;a2erF;ma15p1B;c6nd5r3s2taly,vory coast;le of m19rael;a2el1;n,q;ia,oI;el1;aiSon2ungary;dur0Mg kong;aAermany,ha0Pibralt9re7u2;a5ern4inea2ya0O;!-biss2;au;sey;deloupe,m,tema0P;e2na0M;ce,nl1;ar;bTmb0;a6i5r2;ance,ench 2;guia0Dpoly2;nes0;ji,nl1;lklandTroeT;ast tim6cu5gypt,l salv5ngl1quatorial3ritr4st2thiop0;on0; guin2;ea;ad2;or;enmark,jibou4ominica3r con2;go;!n B;ti;aAentral african 9h7o4roat0u3yprQzech2; 8ia;ba,racao;c3lo2morPngo-brazzaville,okFsta r03te d'ivoiK;mb0;osD;i2ristmasF;le,na;republic;m2naTpe verde,yman9;bod0ero2;on;aFeChut00o8r4u2;lgar0r2;kina faso,ma,undi;azil,itish 2unei;virgin2; is2;lands;liv0nai4snia and herzegoviGtswaGuvet2; isl1;and;re;l2n7rmuF;ar2gium,ize;us;h3ngladesh,rbad2;os;am3ra2;in;as;fghaFlCmAn5r3ustr2zerbaijH;al0ia;genti2men0uba;na;dorra,g4t2;arct6igua and barbu2;da;o2uil2;la;er2;ica;b2ger0;an0;ia;ni2;st2;an",Region:"true¦0:2M;1:2S;2:2J;a2Pb2Cc1Yd1Tes1Sf1Qg1Kh1Gi1Bj17k12l0Zm0On07o05pZqWrTsKtFuCv9w5y3zacatec2T;akut0o0Du3;cat2k07;a4est 3isconsin,yomi1L;bengal,vi6;rwick2Ashington3;! dc;er4i3;rgin0;acruz,mont;dmurt0t3;ah,tar3; 2Ka0W;a5e4laxca1Qripu1Wu3;scaDva;langa1nnessee,x2E;bas0Um3smNtar24;aulip2Cil nadu;a8i6o4taf10u3ylh1E;ffYrr03s19;me1Bno1Puth 3;cVdU;ber0c3kkim,naloa;hu2ily;n4skatchew2xo3;ny; luis potosi,ta catari1;a3hode9;j3ngp06;asth2shahi;ingh24u3;e3intana roo;bec,en5reta0Q;ara7e5rince edward3unjab; i3;sl0A;i,nnsylv3rnambu0A;an0;!na;axa0Xdisha,h3klaho1Zntar3reg6ss0Ax0F;io;aIeDo5u3;evo le3nav0V;on;r3tt16va scot0;f8mandy,th3; 3ampton15;c5d4yo3;rk13;ako1M;aroli1;olk;bras1Lva0Bw3; 4foundland3;! and labrador;brunswick,hamp0Wjers3mexiRyork state;ey;galOyarit;a9eghala0Mi5o3;nta1r3;dov0elos;ch5dlanCn4ss3zor11;issippi,ouri;as geraOneso18;ig2oac2;dhy12harasht0Gine,ni4r3ssachusetts;anhao,i el,ylF;p3toba;ur;anca0Ie3incoln0IouisH;e3iR;ds;a5e4h3omi;aka06ul1;ntucky,ra01;bardino,lmyk0ns0Qr3;achay,el0nata0X;alis5har3iangxi;kh3;and;co;daho,llino6n3owa;d4gush3;et0;ia1;is;a5ert4i3un2;dalFm0D;fordZ;mpYrya1waii;ansu,eorg0lou7oa,u3;an4erre3izhou,jarat;ro;ajuato,gdo3;ng;cesterS;lori3uji2;da;sex;ageTe6o4uran3;go;rs3;et;lawaLrbyK;aEeaDh8o3rimea ,umbr0;ahui6l5nnectic4rsi3ventry;ca;ut;i02orado;la;e4hattisgarh,i3uvash0;apQhuahua;chn4rke3;ss0;ya;ra;lFm3;bridge6peche;a8ihar,r7u3;ck3ryat0;ingham3;shi3;re;emen,itish columb0;h0ja cal7lk6s3v6;hkorto3que;st2;an;ar0;iforn0;ia;dygea,guascalientes,lAndhr8r4ss3;am;izo1kans4un3;achal 6;as;na;a 3;pradesh;a5ber4t3;ai;ta;ba4s3;ka;ma",Place:"true¦a0Eb0Bc04d03e02f00gVhUiRjfk,kOlMmJneGoFpBque,rd,s9t6u5v4w1y0;akutOyz;ake isFis1y0;!o;!c;a,ostok,t;laanbaatar,p02safa,t;ahiti,e1he 0;bronx,hamptons;nn,x;a0fo,oho,t,under7yd;khalNsk;a2e1h0itcairn;l,x;k,nnN;!cif04;kla,nt,rd;b1w eng0;land;!r;a1co,i0t,uc;dNnn;gadZlibu,nhattZ;a0gw,hr;s,x;an1osrae,rasnoyar0ul;sk;!s;a1cn,da,nd0st;ianRochina;!x;arlem,kg,nd,oHwy;a3re0;at 0enwich;brita0lakH;in;!y village;co,l0ra;!a;urope,vergladC;ak,en,fw,ist,own4xb;al5dg,gk,h2l1o0rA;lo,nn;!t;a1ina0uuk;town;morro,tham;!if;cn,e1kk,l0rooklyn;vd;l air,verly hills;frica,lta,m7n3r2sia,tl1ve,zor0;es;!ant2;ct1iz;adyr,tarct0;ic0; oce0;an;ericas,s",MaleName:"true¦0:E4;1:D5;2:DN;3:AX;4:D1;5:CF;6:B5;7:CV;8:C7;9:DJ;A:DK;B:A5;C:C1;aCNbBKcAId9Ge8Mf84g7Hh6Ti6Dj5Dk51l4Cm34n2So2Mp2Equ2Cr1Ls11t0Eu0Dv07wTxSyIzD;aDor0;cDh9Skaria,n5V;hEkD;!aCL;ar5VeCK;aLoFuD;sDu2JvBX;if,uf;nFsEusD;ouf,sD;ef;aDg;s,tD;an,h0;hli,nBLssX;avi3ho4;aMeKiFoDyaC1;jcie8Blfgang,odrow,utD;!er;lDnst1;bFey,frD0lD;aBCiD;am,e,s;e9Eur;i,nde6sD;!l8t1;de,lErrAyD;l1ne;lDt3;aA9y;aGiDladimir,ojte7Y;cEha0kt68nceDrgAIva0;!nt;e3Ut66;lentDnA4;in4X;ghBUlyss5Bnax,sm0;aXeShOiMoHrFuEyD;!l3ro7s1;n9r5B;avAVeDist0oy,um0;ntANv5Yy;bGdFmDny;!as,mDoharu;aCSie,y;!d;iBy;mDt5;!my,othy;adFeoEia8FomD;!as;!do8O;!de5;dGrD;en9KrD;an9JeDy;ll,n9I;!dy;dgh,ha,iDnn3req,tsu4S;cB4ka;aTcotRePhLiJoHpenc3tDur1Uylve9Jzym1;anFeDua8C;f0phBSvDwa8B;e61ie;!islaw,l8;lom1nBEuD;leyma7ta;dDlBm1yabonga;!dhart7An8;aFeD;lDrm0;d1t1;h7Tne,qu0Zun,wn,y7;aDbasti0k29l4Qrg4Nth,ymoAT;m5n;!tD;!ie,y;lEmDnti2Dq5Aul;!ke5LmCu4;ik,vato7W;aXeTheA9iPoHuEyD;an,ou;b7MdEf5pe7RssD;!elBY;ol3Ey;an,bJc66dIel,geHh0landBPmGnFry,sEyD;!ce;coe,s;!aAGnC;an,eo;l46r;e5Ng3n8olfo,ri79;bCeB7;cDl8;ar6Pc6OhEkDo;!ey,ie,y;a99ie;gEid,ubAx,yDza;an1InY;gA8iD;naA4s;ch70fa4lHmGndFpha4sEul,wi2HyD;an,mo82;h7Vm5;alBDol2Uy;iATon;f,ph;ent2inD;cy,t1;aIeGhilFier72ol,rD;aka16eD;m,st1;!ip,lip;dALrcy,tD;ar,e3Gr1X;b4Kdra7Ft4ZulD;!o17;ctav3Fi3liv3mAFndrej,rHsEtDum9wA;is,to;aEc9k9m0vD;al5Z;ma;i,l53vL;aLeJiFoDu3A;aDel,j5l0ma0r3K;h,m;cEg4i49kD;!au,h7Uola;holBkDolB;!olB;al,d,il,ls1vD;il8Y;hom,thD;anDy;!a4i4;aZeWiMoHuEyD;l2Jr1;hamEr6XstaD;fa,p5C;ed,mH;di0We,hamFis2FntEsDussa;es,he;e,y;ad,ed,mD;ad,ed;cIgu4hai,kGlFnEtchD;!e6;a8Aik;house,o0Bt1;ae5YeA4olD;aj;ah,hDk8;aEeD;al,l;el,l;hElv2rD;le,ri6v2;di,met;ay0ck,hTjd,ks2DlRmadWnQrKs1tFuricExD;!imilian9Nwe6;e,io;eGhEiBtDus,yB;!eo,hew,ia;eDis;us,w;j,o;cHio,kGlFqu7Dsha6tDv2;iDy;!m,n;in,on;!el,oPus;!el9IoOus;iGu4;achDcolm,ik;ai,y;amEdi,eDmoud;sh;adDm5T;ou;aXeQiOlo3EoKuEyD;le,nd1;cGiFkDth3uk;aDe;!s;gi,s,z;as,iaD;no;g0nn7SrenFuDv8Jwe6;!iD;e,s;!zo;am,oD;n4r;a8Cevi,la5JnIoGst3thaFvD;eDi;nte;bo;!nD;!a6Sel;!ny;mFnErDur5Hwr5H;ry,s;ce,d1;ar,o5A;aLeGhaled,iDrist5Iu4Vy6X;er0p,rD;by,k,ollD;os;en0iGnDrmit,v44;!dEnDt5Z;e1Ay;a6ri59;r,th;cp3j5m66na73rEsp9them,uD;ri;im,l;a02eUiSoGuD;an,lDst2;en,iD;an,en,o,us;aNeLhnKkubBnIrGsD;eEhDi8Bue;!ua;!ph;dDge;an,i,on;!aDny;h,s,th5I;!ath5Hie,nC;!l,sDy;ph;o,qu2;an,mD;!mC;d,ffIrFsD;sDus;!e;a6BemEmai7oDry;me,ni0Y;i7Ty;!e60rD;ey,y;cKdAkImHrFsEvi3yD;!dAs1;on,p3;ed,od,rDv56;e5Nod;al,es4Xis1;a,e,oDub;b,v;k,ob,quD;es;aWbQchiPgNkeMlija,nuLonut,rJsFtDv0;ai,suD;ki;aEha0i7DmaDsac;el,il;ac,iaD;h,s;a,vinDw2;!g;k,nngu5S;!r;nacDor;io;ka;ai,rahD;im;aPeJoIuDyd9;be2KgGmber4WsD;eyEsD;a2e2;in,n;h,o;m3ra3Gsse2wa4B;aHctGitGnrErD;be2Dm0;iDy;!q11;or;th;bMlLmza,nKo,rFsEyD;a4JdA;an,s0;lGo50rFuDv8;hi4Gki,tD;a,o;is1y;an,ey;k,s;!im;ib;aVeRiPlenOoLrHuD;ilEsD;!tavo;herme,lerD;mo;aFegDov3;!g,orD;io,y;dy,h5Wnt;nzaErD;an,d1;lo;!n;lbe5Ano,oD;rg3Hvan5A;ne,oFrD;aDry;ld,rd5H;ffr8rge;brElArDv2;la28r3Sth,y;e3EielD;!i5;aTePiNlLorr0NrD;anFedDitz;!dCeDri2B;ri2A;cFkD;!ie,lD;in,yn;esLisD;!co,z36;etch3oD;yd;d4lDnn,onn;ip;deriFliEng,rnD;an06;pe,x;co;bi0di,hd;ar04dZfrYit0lSmKnHo2rFsteb0th0uge7vDymAzra;an,eD;ns,re36;gi,i0DnDrol,v2w2;est4Pie;oEriqDzo;ue;ch;aJerIiEmD;aIe2Z;lErD;!h0;!iD;o,s;s1y;nu4;be0Cd1iGliFmEt1viDwood;n,s;er,o;ot1Ys;!as,j4NsD;ha;a2en;!dCg9mGoEuEwD;a2Din;arD;do;o0Wu0W;l,nD;est;a01eRiOoHrGuFwEylD;an,l0;ay7ight;a7dl8nc0st2;ag0ew;minGnEri0ugDvydBy2D;!lB;!a2MnDov0;e6ie,y;go,iDykB;cDk;!k;armuEeDll1on,rk;go;id;anKj0lbeJmetri5nHon,rGsFvEwDxt3;ay7ey;en,in;hawn,mo0B;ek,ri0I;is,nDv3;is,y;rt;!dD;re;an,lNmLnKrGvD;e,iD;! lucDd;as,ca;en,iFne6rDyl;eDin,yl;l3Bn;n,o,us;!e,i4ny;iDon;an,en,on;e,lB;as;a09e07hYiar0lNoIrGuEyrD;il,us;rtD;!is;aDistob0U;ig;dy,lGnErD;ey,neli5y;or,rD;ad;by,e,in,l2t1;aIeFiDyK;fDnt;fo0Ft1;meEt5velaD;nd;nt;rFuEyD;!t1;de;enD;ce;aIeGrisEuD;ck;!tD;i0oph3;st3;er;d,rDs;b4leD;s,y;cDdric,s9;il;lGmer1rD;ey,lEro6y;ll;!os,t1;eb,v2;a07eZiVlaUoRrEuDyr1;ddy,rtK;aLeGiFuEyD;an,ce,on;ce,no;an,ce;nEtD;!t;dEtD;!on;an,on;dEndD;en,on;!foDl8y;rd;bErDyd;is;!by;i7ke;bFlEshD;al;al,lC;ek;nHrDshoi;at,nEtD;!r1C;aDie;rd14;!edict,iEjam2nC;ie,y;to;kaMlazs,nHrD;n8rDt;eDy;tt;ey;dDeE;ar,iD;le;ar17b0Vd0Rf0Pgust2hm0Mi0Jja0Il04m00nSputsiRrIsaHuFveEyDziz;a0kh0;ry;gust5st2;us;hi;aKchJiIjun,maHnFon,tDy0;hDu09;ur;av,oD;ld;an,nd0H;!el,ki;ie;ta;aq;as,dIgel0CtD;hoGoD;i7nD;!i09y;ne;ny;er,reDy;!as,i,s,w;iFmaDos;nu4r;el;ne,r,t;an,bePdAeJfHi,lGonFphXt1vD;aNin;on;so,zo;an,en;onTrD;edU;c,jaGksandFssaGxD;!andD;er,ru;ar,er;ndD;ro;rtN;ni;dAm9;ar;en;ad,eD;d,t;in;onD;so;aEi,olfDri0vik;!o;mDn;!a;dHeGraEuD;!bakr,lfazl;hDm;am;!l;allIelFoulaye,ulD;!lDrF;ah,o;! rD;ahm0;an;ah;av,on",LastName:"true¦0:9F;1:9V;2:9H;3:9X;4:9N;5:8J;6:9K;7:A0;8:9E;9:88;A:6E;B:77;C:6J;a9Ub8Lc7Kd6Xe6Rf6Dg5Vh58i54j4Pk45l3Nm2Rn2Eo26p1Nquispe,r17s0Ft05vVwOxNyGzD;aytsADhD;aDou,u;ng,o;aGeun7ZiDoshiA9un;!lD;diDmaz;rim,z;maDng;da,guc97mo6UsDzaB;aBhiA7;iao,u;aHeGiEoDright,u;jc8Sng;lDmm0nkl0sniewsB;liA1s3;b0iss,lt0;a5Rgn0lDng,tanabe;k0sh;aHeGiEoDukA;lk5roby5;dAllalDnogr2Zr0Zss0val37;ba,obos;lasEsel7N;lGn dFrg8EsEzD;qu7;ily9Oqu7silj9O;en b35ijk,yk;enzue95verde;aLeix1JhHi4j6ka3IoGrFsui,uD;om4ZrD;c4n0un1;an,embl8TynisB;dor95lst31m2rr9th;at5Mi7LoD;mErD;are6Ylaci64;ps3s0Y;hirAkah8Dnaka;a00chWeThPiNmKoItFuEvDzabo;en8Aobod34;ar7bot2lliv4zuB;aEein0oD;i67j3Lyan8V;l6rm0;kol5lovy5re6Psa,to,uD;ng,sa;iDy5Z;rn5tD;!h;l5YmDngh,rbu;mo6Do6J;aFeDimizu;hu,vchD;en7Cuk;la,r17;gu8mDoh,pulve8Trra4R;jDyD;on5;evi6Filtz,miDneid0roed0ulz,warz;dEtD;!z;!t;ar42h6ito,lFnDr2saBto,v2;ch7d0AtDz;a4Pe,os;as,ihAm3Zo0Q;aOeNiKoGuEyD;a66oo,u;bio,iz,sD;so,u;bEc7Bdrigue57g03j73mDosevelt,ssi,ta7Nux,w3Z;a4Be0O;ertsDins3;!on;bei0LcEes,vDzzo;as,e8;ci,hards3;ag4es,it0ut0y9;dFmEnDsmu7Zv5F;tan1;ir7os;ic,u;aSeLhJiGoErDut6;asad,if5Zochazk1W;lishc24pDrti62u55we66;e2Tov48;cEe09nD;as,to;as60hl0;aDillips;k,m,n5K;de3AetIna,rGtD;ersErovDtersC;!a,ic;en,on;eDic,ry,ss3;i8ra,tz,z;ers;h71k,rk0tEvD;ic,l3T;el,t2O;bJconnor,g2ClGnei5PrEzD;demir,turk;ella3MtDwe5N;ega,iz;iDof6GsC;vDyn1F;ei8;aPri1;aLeJguy1iFoDune44ym4;rodahl,vDwak;ak3Uik5otn56;eEkolDlsCx3;ic,ov6X;ls1miD;!n1;ils3mD;co42ec;gy,kaEray4varD;ro;jiDmu8shiD;ma;aXcVeQiPoIuD;lGnFrDssoli5T;atDpUr68;i,ov2;oz,te4B;d0l0;h4lIo0HrEsDza0Z;er,s;aFeEiDoz5r3Ete4B;!n6F;au,i8no,t4M;!l9;i2Rl0;crac5Ohhail5kke3Qll0;hmeGij0j2ElFndErci0ssiDyer19;!er;e3Bo2Z;n0Io;dAti;cartDlaughl6;hy;dMe6Dgnu5Ei0jer34kLmJnci59rFtEyD;er,r;ei,ic,su1N;iEkAqu9roqu6tinD;ez,s;a54c,nD;!o;a52mD;ad5;e5Oin1;rig4Ns1;aSeMiIoGuEyD;!nch;k2nDo;d,gu;mbarDpe2Rvr2;di;!nDu,yana1R;coln,dD;bDholm;erg;bed5TfeGhtFitn0kaEn6rDw2G;oy;!j;in1on1;bvDvD;re;iDmmy,rsCu,voie;ne,t11;aTennedy,h4iSlQnez46oJrGuEvar4woD;k,n;cerDmar58znets5;a,o2G;aDem0i2Zyeziu;sni3PvD;ch3U;bay4Frh0Jsk0TvaFwalDzl5;czDsB;yk;cFlD;!cDen3Q;huk;!ev2ic,s;e6uiveD;rt;eff0l2mu8nnun1;hn,lloe,minsBrEstra31to,ur,yDzl5;a,s0;j0GlsC;aMenLha2Pim0QoEuD;ng,r2;e2JhFnErge2Ju2NvD;anA;es,ss3;anEnsD;en,on,t3;nesDsC;en,s1;ki26s1;cGkob3RnsDrv06;en,sD;enDon;!s;ks3obs1;brahimAglesi3Ake4Ll0CnoZoneFshikEto,vanoD;u,v4A;awa;scu;aPeIitchcock,jaltal6oFrist46uD;!aDb0gh9ynh;m4ng;a23dz2fEjga2Sk,rDx3B;ak0Yvat;er,fm3B;iGmingw3NnErD;nand7re8;dDriks1;ers3;kkiEnD;on1;la,n1;dz2g1lvoLmJnsCqIrr0SsFuEyD;as36es;g1ng;anEhiD;mo0Q;i,ov08;ue;alaD;in1;rs1;aMeorgLheorghe,iJjonIoGrEuDw3;o,staf2Utierr7zm4;ayDg2iffitUub0;li1G;lub3Rme0JnD;calv9zale0I;aj,i;l,mDordaL;en7;iev3B;gnJlGmaFnd2No,rDs2Nuthi0;cDza;ia;ge;eaElD;agh0i,o;no;e,on;ab0erMiIjeldsted,lor9oGrFuD;cDent9ji3F;hs;an1Wiedm4;ntaDrt6st0urni0;na;lipEsD;ch0;ovD;!ic;hatAnandeVrD;arDei8;a,i;ov2;dHinste6riksCsDva0D;cob2ZpDtra2X;inoDosiM;za;en,s3;er,is3wards;aUeMiKjurhuJoHrisco0YuEvorakD;!oQ;arte,boEmitru,rDt2U;and,ic;is;g4he0Hmingu7n2Ord19tD;to;us;aDmitr29ssanayake;s,z; GbnaFlEmirDrvis1Lvi,w4;!ov2;gado,ic;th;bo0groot,jo03lEsilDvri9;va;a cruz,e3uD;ca;hl,mcevsBnErw6t2EviD;d5es,s;ieDku1S;ls1;ki;a05e00hNiobMlarkLoFrD;ivDuz;elli;h1lGntFop0rDs26x;byn,reD;a,ia;i,rer0O;em4liD;ns;!e;anu;aLeIiu,oGriDuJwe;stD;eDiaD;ns1;i,ng,uFwDy;!dhury;!n,onEuD;ng;!g;kEnDtterjee,v7;!d,g;ma,raboD;rty;bGl09ng2rD;eghetEnD;a,y;ti;an,ota0M;cer9lder3mpbeIrFstDvadi08;iDro;llo;doEt0uDvalho;so;so,zo;ll;es;a09eXhUiSlNoGrFyD;rne,tyD;qi;ank5iem,ooks,yant;gdan5nFruya,su,uchEyHziD;c,n5;ard;darDik;enD;ko;ov;aEondD;al;nEzD;ev2;co;ancRshwD;as;a01oDuiy4;umDwmD;ik;ckNethov1gu,ktLnJrD;gGisFnD;ascoDds1;ni;ha;er,mD;ann;gtDit7nett;ss3;asD;hi;er,ham;b2ch,ez,hMiley,kk0nHrDu0;bEnDua;es,i0;ieDosa;ri;dDik;a8yopadhyD;ay;ra;er;k,ng;ic;cosZdYguilXkhtXlSnJrGsl4yD;aEd6;in;la;aEsl4;an;ujo,ya;dFgelD;ovD;!a;ersGov,reD;aDjL;ss1;en;en,on,s3;on;eksejGiyGmeiFvD;ar7es;ez;da;ev;ar;ams;ta",WeekDay:"true¦fri2mon2s1t0wednesd3;hurs1ues1;aturd1und1;!d0;ay0;!s",Month:"true¦aBdec9feb7j2mar,nov9oct1sep0;!t8;!o8;an3u0;l1n0;!e;!y;!u1;!ru0;ary;!em0;ber;pr1ug0;!ust;!il",Date:"true¦ago,t2week0yesterd4; e0e0;nd;mr2o0;d0morrow;ay;!w",FirstName:"true¦aKblair,cGdevFgabrieEhinaDjBk8l7m3nelly,quinn,re2sh0;ay,e0iloh;a,lby;g6ne;a1el0ina,org5;!okuh9;naia,r0;ion,lo;ashawn,uca;asCe1ir0rE;an;lsAnyat2rry;am0ess6ie,ude;ie,m5;ta;le;an,on;as2h0;arl0eyenne;ie;ey,sidy;lex2ndr1ubr0;ey;a,ea;is",Person:"true¦ashton kutchTbScNdLeJgastOhHinez,jFkEleDmCnettKoBp9r4s3t2v0;a0irgin maH;lentino rossi,n go3;aylor,heresa may,iger woods,yra banks;addam hussain,carlett johanssKlobodan milosevic,uC;ay romano,e3o1ush limbau0;gh;d stewart,nald0;inho,o;ese witherspoFilly;a0ipJ;lmIris hiltD;prah winfrFra;essiaen,itt romnEubarek;bron james,e;anye west,iefer sutherland,obe bryant;aime,effers8k rowli0;ng;alle ber0itlBulk hogan;ry;ff0meril lagasse,zekiel;ie;a0enzel washingt2ick wolf;lt1nte;ar1lint0;on;dinal wols1son0;! palm2;ey;arack obama,rock;er",Verb:"true¦awak9born,cannot,fr8g7h5k3le2m1s0wors9;e8h3;ake sure,sg;ngth6ss6;eep tabs,n0;own;as0e2;!t2;iv1onna;ight0;en",PhrasalVerb:"true¦0:7L;1:79;2:7X;3:7N;4:72;5:80;6:7P;7:6V;8:78;9:7J;A:6W;B:5Z;C:7S;D:7K;a81b6Lc5Rd5Me5Lf4Kg41h3Kiron0j3Gk3Bl2Vm2Jn2Ho2Fp1Wquiet7Ar1Js0CtSuQvacuum 1wHyammer9zE;eroBip FonE;e0k0;by,up;aLeHhGiForErit5G;d 1k33;mp0n2Vpe0r7s7;eel Dip 85;aFiEn2J;gh 09rd0;n Dr E;d2in,o5J;it 61k7lk6rm 6Csh 7Nt6Qv51;rge9sE;e AherB;aTeRhPiLoJrGuEype 69;ckBrn E;d2in,o3Sup;aFiEot0y 2I;ckle6Rp 7T;ck6Qde Y;ne6Pp Es4O;d2o73up;ck GdFe Egh6Bme0p o0Gre0;aw3ba4d2in,up;e 61y 1;by,o7D;ink Erow 6D;ba4ov8up;aEe 5Zll53;m 1r X;ck9ke Flk E;ov8u54;aEba4d2in,o3Cup;ba4ft8p59w3;a0Jc0Ie0Ch08i05l01m00nZoYpTquare StKuIwE;earGiE;ngFtch E;aw3ba4o77; by;ck Eit 1m 1ss0;in,up;aJe0WiIoGrEuc3G;aigh1WiE;ke 6Gn3A;p Erm1Z;by,in,o6T;n3Br 1tc3T;c3Amp0nd Er6Zve6y 1;ba4d2up;d2o6Pup;ar37eHiGlFrEur9;ing9uc7;a3Fit 5B;l13n 1;e5Sll0;be2Wrt0;ap 4Sow D;ash 5Foke0;eep FiEow A;c3Wp 1;in,oE;ff,v8;gn 4XngFt Ez7;d2o5up; al54le0;aGoEu4T;ot Eut0w 6D;aw3ba4f3Go67;c2PdeBk58ve6;e Ill1And HtE; Etl4H;d2in,o5upE;!on;aw3ba4d2in,o27up;o5Mto;al51out0rap51;il6v7;aPeMiLoHuE;b 4Ule0n Estl7;aEba4d2in5Jo3Ut39u3S;c26w3;ll Got FuE;g2Tnd6;a27f30o5;arCin,o5;ng 53p6;aEel6inBnt0;c5Dd E;o31u0I;c24t0;aSeRiPlNoLrIsyc2HuE;ll Gt E;aEba4d2in,o1Ot3Gup;p3Lw3;ap3Kd2in,o5t3Eup;attle9ess FiHoE;p 1;ah1Oon;iEp 5Hr3Yur4Jwer 5H;nt0;ay4DuE;gBmp A;ck Eg0le9n Ap4A;o2Yup;el 4KncilB;c42ir 3Un0ss GtFy E;ba4o54; d2c24;aw3ba4o18;pEw3X;e3Wt D;arrow46erd0oE;d6te45;aMeJiIoGuE;ddl7lE;l 3I;c1Dp 1uth6ve E;al3Nd2in,o5up;ss0x 1;asur7lFss E;a1Gup;t A;ke Fn ArEs1Px0;k Ary6;do,o48up;aRePiKoEuck0;aIc3Hg HoEse0;k Ese3F;aft8ba4d2forw2Jin46ov8uE;nd8p;in,o0M;d A;e HghtGnFsEv1V;ten 4M;e 1k 1; 1e37;arCd2;av1Jt 37velE; o3U;c7p 1sh Etch9ugh6y20;in3Uo5;eFick6nock E;d2o3Q;eEyB;l 2Pp E;aw3ba4d2fTin,o07to,up;aGoFuE;ic7mpB;ke31t35;c3Azz 1;aQeLiIoFuE;nker32rry 1s0W;lEneBrse2X;d Ee 1;ba4d2fast,o01up;de Ft E;ba4on,up;aw3o5;aElp0;d Gl 2Ar Et 1;fEof;rom;in,oTu1H;c02m 1nFve Ez25;it,to;d Eg 2FkerG;d2in,o5;aTeMive Kloss 22oGrFunE; f0N;in3How 2B; Eof 21;aFb1Dit,oErCt0Pu18;ff,n,v8;bo5ft8hKw3;aw3ba4d2in,oEup,w3;ff,n,ut;aJek0t E;aFb17d2oErCup;ff,n,ut,v8;cFhEl1XrCt,w3;ead;ross;r 1;d aFnE;g 1;bo5;a08e01iSlOoKrGuE;cEel 1;k 1;eFighten Eown9y 1;aw3o2S;eEshe1N; 1z7;lGol E;aEwi1G;bo5rC;d Alow 1;aFeEip0;sh0;g Ake0mErE;e 2R;gLlJnHrFsEzzle0;h 2P;e Em 1;aw3ba4up;d0isE;h 1;e El 19;aw3fJ;ht ba4ure0;eJnFsE;s 1;cGd E;fEo25;or;e D;dVl 1;cIll Erm0t0W;ap04bGd2in,oFtE;hrough;ff,ut,v8;a4ehi20;e 0L;at0dge0nd 0Ky7;oHrE;aFess Aop E;aw3bUin,o1E;g9w9; 0Dubl7;aXhUlean AoHrEut 10;ack9eep Eoss D;by,d2oEup;n,ut;me HoFuntE; o1Q;k 1l E;d2o1I;aKbJforHin,oGtFuE;nd8;ogeth8;ut,v8;th,wE;ard;a4y;pErCw3;art;eEipB;ck Der E;on,up;lKncel0rHsGtch FveB; in;o19up;h Dt6;ry FvE;e Y;aw3o15;l Em05;aEba4d2o13up;rCw3;a0Ke0Bl04oVrJuE;bblGcklWil02lk AndlWrn 08st FtEy 13zz6;t D;in,o5up;e E;ov8;anOeaMiFush E;o0Oup;ghIng E;aFba4d2forEin,o5up;th;bo5lErCw3;ong;teE;n 1;k E;d2in,o5up;ch0;arLgKil An7oHssGttlFunce Ex D;aw3ba4;e A; arC;k Dt 1;e 1;d2up; d2;d 1;aJeed0oEurt0;cGw E;aw3ba4d2o5up;ck;k E;in,oL;ck0nk0st6; oKaHef 1nd E;d2ov8up;er;up;r0t E;d2in,oEup;ff,ut;ff,nE;to;ck Kil0nGrgFsE;h D;ain9e D;g Dk9; on;in,o5; o5;aw3d2o5up;ay;cNdJsk Guction6; oE;ff;arCo5;ouE;nd;d E;d2oEup;ff,n;own;t E;o5up;ut",Modal:"true¦c5lets,m4ought3sh1w0;ill,o5;a0o4;ll,nt;! to,a;ay,ight,ust;an,o0;uld",Adjective:"true¦0:7P;1:84;2:83;3:8A;4:7W;5:5S;6:4N;7:4O;8:58;9:6I;A:81;a6Wb6Gc63d5Je54f4Hg49h3Wi39j37k36l2Vm2Ln2Bo1Wp1Dquack,r12s0Ft07uMvJwByear5;arp0eFholeEiDoB;man5oBu6P;d6Rzy;despr7Ls5S;!sa7;eClBste2A;co1Nl o4W;!k5;aCiBola4M;b89ce versa,ol5H;ca3gabo6Gnilla;ltUnHpCrb5Msu4tterB;!mo7G; Eb1SpDsBti1M;ca7etBide dKtairs;!ti2;er,i3U;f36to da1;aLbeco75convin29deIeHfair,ivers4knGprecedVrEsCwB;iel3Nritt6A;i1XuB;pervis0spec3Y;eBu5;cognHgul6Tl6T;own;ndi2v64xpect0;cid0rB;!grou5ZsB;iz0tood;b7pp0Dssu6UuthorB;iz0;i26ra;aGeEhDi6AoCrB;i1oubl0us3M;geth8p,rp6Vuc67;ough4Wril33;en60l32mpBrr2X;o6Ati2;boo,lBn;ent0;aWcVeThSiQmug,nobbi3LoOpNqueami3LtFuBymb6H;bDi gener5DpBrpri6D;erBre0N;! dup8b,i2C;du0seq52;anda77eGiFrBunni2y3F;aightCiB;ki2p0; fBfB;or5K;ll,r5S;aBreotyp0;dfa6Cmi2;a55ec2Gir1Hlend6Cot on; call0le,mb8phist1XrBu0Vvi48;d6Ary;gnifica3nB;ce51g7;am2Re8ocki2ut;cBda1em5lfi32ni1Wpa6Jre6;o1Er42;at5Gient28reec5G;cr0me;aJeEiCoB;bu60tt51uQy4;ghtBv4;!-2Bf9;ar,bel,condi1du6Dfres5AlEpublic42sCtard0vB;ea26;is4CoB;lu1na3;aQe1Cuc4A;b5TciBllyi2;al,st;aOeLicayu6lac5Ropuli5QrCuB;bl5Jmp0n51;eGiDoB;!b07fu5RmiBp8;ne3si2;mCor,sBva1;ti6;a53e;ci5MmB;a0EiB;er,um;ac20rBti1;feAma2XpleBv38;xi2;rBst;allelDtB;-tiBi4;me;!ed;bLffJkIld fashion0nHpGrg1Eth8utFvB;al,erB;!all,niCt,wB;eiBrouB;ght;do0Ter,g2Qsi4B;en,posi1; boa5Og2Oli6;!ay; gua5MbBli6;eat;eDsB;cBer0Eole1;e6u3O;d2Xse;aJeIiHoBua4X;nFrCtB;ab7;thB;!eB;rn;chala3descri58stop;ght5;arby,cessa44ighbor5xt;k0usia1A;aIeGiDoBultip7;bi7derBl0Vnth5ot,st;a1n;nBx0;dblo0RiaBor;tu37;ande3Qdi4NnaBre;ci2;cBgenta,in,j01keshift,le,mmoth,ny,sculi6;ab33ho;aKeFiCoBu15;uti14vi2;mCteraB;l,te;it0;ftEgBth4;al,eCitiB;ma1;nda3K;!-0C;ngu3Zst,tt8;ap1Xind5no0A;agg0uB;niMstifi0veni7;de4gno4Klleg4mQnEpso 20rB;a1rB;eleBita0J;va3; KaJbr0corIdGfluenQiQnFsEtCviB;go0Fti2;aAen3SoxB;ic3B;a6i2Vul0D;a1er,oce3;iCoB;or;reA;deq3Qppr33;fBsitu,vitro;ro3;mFpB;arDerfeAoBrop8;li1rtB;a3ed;ti4;eBi0S;d2Vn3C;aIeFiDoBumdr3I;ne36ok0rrBs08ur5;if2Z;ghfalut1QspB;an2X;aClB;liYpf9;li2;lEnDrB;d04roB;wi2;dy;f,low0;ainf9ener2Oiga24lHoGraDuB;ilBng ho;ty;cCtB;ef9is;ef9;ne,od;ea2Iob4;aTeNinMlKoFrB;a1VeDoz1MustB;raB;ti2;e2Gq10tf9;oDrB; keeps,eBm8tuna1;g03ign;liB;sh;aBue3;g31tte1P;al,i1;dFmCrB;ti7;a7ini6;ne;le; up;bl0i3l27r Cux,voB;ri1uri1;oBreac1E;ff;aLfficie3lKmHnFreAthere4veExB;aAcess,pe1QtraCuB;be2Nl0E;!va1E;n,ryday; BcouraEti0O;rou1sui1;erCiB;ne3;gi2;abo23dMe17i1;g8sB;t,ygB;oi2;er;aReJiDoBrea14ue;mina3ne,ubB;le,tf9;dact1Bfficu1OsCvB;er1K;creDeas0gruntl0hone1FordCtB;a3ressM;er5;et; HadpGfFgene1PliDrang0spe1PtCvoB;ut;ail0ermin0;be1Mca1ghB;tf9;ia3;an;facto;i5magBngeroUs0G;ed,i2;ly;ertaMhief,ivil,oDrB;aBowd0u0G;mp0vZz0;loImGnCrrBve0P;eAu1I;cre1fu0LgrDsCtB;empo0Dra0E;ta3;ue3;mer08pleB;te,x;ni4ss4;in;aNeIizarHlFoCrB;and new,isk,okN;gCna fiUttom,urgeoB;is;us;ank,indB;!i2;re;autif9hiDloCnBst,yoD;eUt;v0w;nd;ul;ckCnkru0WrrB;en;!wards; priori,b0Mc0Jd09fra08g04h03lYmWntiquVppSrMsIttracti06utheHvEwB;aCkB;wa0T;ke,re;ant garCerB;age;de;ntU;leep,piDsuDtonB;isB;hi2;ri2;ab,bitEroDtiB;fiB;ci4;ga3;raB;ry;are3etiNrB;oprB;ia1;at0;aJuB;si2;arEcohCeBiIl,oof;rt;olB;ic;mi2;ead;ainDgressiConiB;zi2;ve;st;id; IeGuFvB;aCerB;se;nc0;ed;lt;pt,qB;ua1;hoc,infinitB;um;cuCtu4u1;al;ra1;erLlKoIruHsCuB;nda3;e3oCtraA;ct;lu1rbi2;ng;te;pt;aBve;rd;aze,e;ra3;nt",Comparable:"true¦0:41;1:4I;2:45;3:2Y;4:4B;5:3X;a4Ob44c3Od3De35f2Rg2Fh24i1Vj1Uk1Rl1Jm1Dn17o15p0Vqu0Tr0KsTtMuIvFw7y6za13;ell27ou4;aBe9hi1Yi7r6;o4y;ck0Ode,l6n1ry,se;d,y;a6i4Mt;k,ry;n1Tr6sK;m,y;a7e6ulgar;nge5rda2xi4;g9in,st;g0n6pco3Mse5;like0t6;i1r6;ue;aAen9hi8i7ough,r6;anqu2Oen1ue;dy,g3Sme0ny,r09;ck,n,rs2P;d40se;ll,me,rt,s6wd45;te5;aVcarUeThRiQkin0FlMmKoHpGqua1FtAu7w6;eet,ift;b7dd13per0Gr6;e,re2H;sta2Ft3;aAe9iff,r7u6;pXr1;a6ict,o4;ig3Fn0U;a1ep,rn;le,rk;e22i3Fright0;ci28ft,l7o6re,ur;n,thi4;emn,id;a6el0ooth;ll,rt;e8i6ow,y;ck,g35m6;!y;ek,nd3D;ck,l0mp3;a6iTort,rill,y;dy,ll0Xrp;cu0Rve0Rxy;ce,ed,y;d,fe,int0l1Vv14;aBe9i8o6ude;mantic,o1Isy,u6;gh,nd;ch,pe,tzy;a6d,mo0H;dy,l;gg7ndom,p6re,w;id;ed;ai2i6;ck,et;aEhoDi1QlCoBr8u6;ny,r6;e,p3;egna2ic7o6;fouYud;ey,k0;li04or,te1B;ain,easa2;ny;in5le;dd,f6i0ld,ranQ;fi10;aAe8i7o6;b3isy,rm15sy;ce,mb3;a6w;r,t;ive,rr01;aAe8ild,o7u6;nda19te;ist,o1;a6ek,llX;n,s0ty;d,tuQ;aBeAi9o6ucky;f0Un7o1Du6ve0w17y0T;d,sy;e0g;g1Tke0tt3ve0;an,wd;me,r6te;ge;e7i6;nd;en;ol0ui1P;cy,ll,n6;sBt6;e6ima8;llege2r6;es7media6;te;ti4;ecu6ta2;re;aEeBiAo8u6;ge,m6ng1R;b3id;ll6me0t;ow;gh,l0;a6f04sita2;dy,v6;en0y;nd1Hppy,r6te5;d,sh;aGenFhDiClBoofy,r6;a9e8is0o6ue1E;o6ss;vy;at,en,y;nd,y;ad,ib,ooI;a2d1;a6o6;st0;t3uiY;u1y;aIeeb3iDlat,oAr8u6;ll,n6r14;!ny;aHe6iend0;e,sh;a7r6ul;get5mG;my;erce8n6rm;an6e;ciC;! ;le;ir,ke,n0Fr,st,t,ulA;aAerie,mp9sse7v6xtre0Q;il;nti6;al;ty;r7s6;tern,y;ly,th0;aFeCi9r7u6;ll,mb;u6y;nk;r7vi6;ne;e,ty;a6ep,nD;d6f,r;!ly;mp,pp03rk;aHhDlAo8r7u6;dd0r0te;isp,uel;ar6ld,mmon,ol,st0ward0zy;se;e6ou1;a6vW;n,r;ar8e6il0;ap,e6;sy;mi4;gey,lm8r6;e5i4;ful;!i4;aNiLlIoEr8u6;r0sy;ly;aAi7o6;ad,wn;ef,g7llia2;nt;ht;sh,ve;ld,r7un6;cy;ed,i4;ng;a7o6ue;nd,o1;ck,nd;g,tt6;er;d,ld,w1;dy;bsu9ng8we6;so6;me;ry;rd",TextOrdinal:"true¦bGeDf9hundredHmGnin7qu6s4t0zeroH;enGh1rFwe0;lfFn9;ir0ousandE;d,t4;e0ixt9;cond,ptAvent8xtA;adr9int9;et0th;e6ie8;i2o0;r0urt3;tie5;ft1rst;ight0lev1;e0h,ie2;en1;illion0;th",Cardinal:"true¦bHeEf8hundred,mHnineAone,qu6s4t0zero;en,h2rGw0;e0o;lve,n8;irt9ousandEree;e0ix5;pt1ven4xt1;adr0int0;illion;i3o0;r1ur0;!t2;ty;ft0ve;e2y;ight0lev1;!e0y;en;illion0;!s",Expression:"true¦a02b01dXeVfuck,gShLlImHnGoDpBshAtsk,u7voi04w3y0;a1eLu0;ck,p;!a,hoo,y;h1ow,t0;af,f;e0oa;e,w;gh,h0;! 0h,m;huh,oh;eesh,hh,it;ff,hew,l0sst;ease,z;h1o0w,y;h,o,ps;!h;ah,ope;eh,mm;m1ol0;!s;ao,fao;a4e2i,mm,oly1urr0;ah;! mo6;e,ll0y;!o;ha0i;!ha;ah,ee,o0rr;l0odbye;ly;e0h,t cetera,ww;k,p;'oh,a0uh;m0ng;mit,n0;!it;ah,oo,ye; 1h0rgh;!em;la",Adverb:"true¦a08by 06d02eYfShQinPjustOkinda,mMnJoEpCquite,r9s5t2up1very,well,ye0;p,s; to,wards5;h1iny bit,o0wiO;o,t6ward;en,us;eldom,o0uch;!me1rt0; of;hYtimes,w09;a1e0;alT;ndomSthN;ar excellDer0oint blank; Nhaps;f3n0;ce0ly;! 0;ag02moW; courIten;ewKo0; longEt 0;onIwithstanding;aybe,eanwhiAore0;!ovB;! aboU;deed,steV;en0;ce;or2u0;lArther0;!moJ; 0ev3;examp0good,suH;le;n1v0;er; mas0ough;se;e0irect1; 1finite0;ly;ju8trop;far,n0;ow; DbroCd nauseam,gBl6ny3part,s2t 0w4;be6l0mo6wor6;arge,ea5; soon,ide;mo1w0;ay;re;l 1mo0one,ready,so,ways;st;b1t0;hat;ut;ain;ad;lot,posteriori",Determiner:"true¦aBboth,d9e6few,l4mu8neiDown,plenty,s3th2various,wh0;at0ich0;evC;at,e4is,ose;everal,ome;a,e0;!ast,s;a1i6l0very;!se;ch;e0u;!s;!n0;!o0y;th0;er"},ar=function(e){const t=e.split("|").reduce((e,t)=>{const r=t.split("¦");return e[r[0]]=r[1],e},{}),r={};return Object.keys(t).forEach((function(e){const a=tr(t[e]);"true"===e&&(e=!0);for(let t=0;t<a.length;t++){const n=a[t];!0===r.hasOwnProperty(n)?!1===Array.isArray(r[n])?r[n]=[r[n],e]:r[n].push(e):r[n]=e}})),r};let nr={"20th century fox":"Organization","7 eleven":"Organization","motel 6":"Organization",g8:"Organization",vh1:"Organization",q1:"Date",q2:"Date",q3:"Date",q4:"Date",her:["Possessive","Pronoun"],his:["Possessive","Pronoun"],their:["Possessive","Pronoun"],themselves:["Possessive","Pronoun"],your:["Possessive","Pronoun"],our:["Possessive","Pronoun"],my:["Possessive","Pronoun"],its:["Possessive","Pronoun"]};const ir={Unit:(e,t)=>{e[t]=["Abbreviation","Unit"]},Cardinal:(e,t)=>{e[t]=["TextValue","Cardinal"]},TextOrdinal:(e,t)=>{e[t]=["Ordinal","TextValue"],e[t+"s"]=["TextValue","Fraction"]},Singular:(e,t,r)=>{e[t]="Singular";let a=r.transforms.toPlural(t,r);e[a]=e[a]||"Plural"},Infinitive:(e,t,r)=>{e[t]="Infinitive";let a=r.transforms.conjugate(t,r),n=Object.keys(a);for(let t=0;t<n.length;t++){let r=a[n[t]];e[r]=e[r]||n[t]}},Comparable:(e,t,r)=>{e[t]="Comparable";let a=r.transforms.adjectives(t),n=Object.keys(a);for(let t=0;t<n.length;t++){let r=a[n[t]];e[r]=e[r]||n[t]}},PhrasalVerb:(e,t,r)=>{e[t]=["PhrasalVerb","Infinitive"];let a=t.split(" "),n=r.transforms.conjugate(a[0],r),i=Object.keys(n);for(let t=0;t<i.length;t++){let o=n[i[t]]+" "+a[1];e[o]=e[o]||["PhrasalVerb",i[t]],r.hasCompound[n[i[t]]]=!0}},Demonym:(e,t,r)=>{e[t]="Demonym";let a=r.transforms.toPlural(t,r);e[a]=e[a]||["Demonym","Plural"]}},or=function(e,t,r){Object.keys(e).forEach(a=>{let n=e[a];"Abbreviation"!==n&&"Unit"!==n||(r.cache.abbreviations[a]=!0);let i=a.split(" ");i.length>1&&(r.hasCompound[i[0]]=!0),void 0===ir[n]?void 0!==t[a]?("string"==typeof t[a]&&(t[a]=[t[a]]),"string"==typeof n?t[a].push(n):t[a]=t[a].concat(n)):t[a]=n:ir[n](t,a,r)})};var sr={buildOut:function(e){let t=Object.assign({},nr);return Object.keys(rr).forEach(r=>{let a=ar(rr[r]);Object.keys(a).forEach(e=>{a[e]=r}),or(a,t,e)}),t},addWords:or};var lr=function(e){let t=e.irregulars.nouns,r=Object.keys(t);for(let a=0;a<r.length;a++){const n=r[a];e.words[n]="Singular",e.words[t[n]]="Plural"}let a=e.irregulars.verbs,n=Object.keys(a);for(let t=0;t<n.length;t++){const r=n[t];e.words[r]=e.words[r]||"Infinitive";let i=e.transforms.conjugate(r,e);i=Object.assign(i,a[r]),Object.keys(i).forEach(t=>{e.words[i[t]]=e.words[i[t]]||t,"Participle"===e.words[i[t]]&&(e.words[i[t]]=t)})}};const ur={g:"Gerund",prt:"Participle",perf:"PerfectTense",pst:"PastTense",fut:"FuturePerfect",pres:"PresentTense",pluperf:"Pluperfect",a:"Actor"};let cr={act:{a:"_or"},ache:{pst:"ached",g:"aching"},age:{g:"ageing",pst:"aged",pres:"ages"},aim:{a:"_er",g:"_ing",pst:"_ed"},arise:{prt:"_n",pst:"arose"},babysit:{a:"_ter",pst:"babysat"},ban:{a:"",g:"_ning",pst:"_ned"},be:{a:"",g:"am",prt:"been",pst:"was",pres:"is"},beat:{a:"_er",g:"_ing",prt:"_en"},become:{prt:"_"},begin:{g:"_ning",prt:"begun",pst:"began"},being:{g:"are",pst:"were",pres:"are"},bend:{prt:"bent"},bet:{a:"_ter",prt:"_"},bind:{pst:"bound"},bite:{g:"biting",prt:"bitten",pst:"bit"},bleed:{pst:"bled",prt:"bled"},blow:{prt:"_n",pst:"blew"},boil:{a:"_er"},brake:{prt:"broken"},break:{pst:"broke"},breed:{pst:"bred"},bring:{pst:"brought",prt:"brought"},broadcast:{pst:"_"},budget:{pst:"_ed"},build:{pst:"built",prt:"built"},burn:{prt:"_ed"},burst:{prt:"_"},buy:{pst:"bought",prt:"bought"},can:{a:"",fut:"_",g:"",pst:"could",perf:"could",pluperf:"could",pres:"_"},catch:{pst:"caught"},choose:{g:"choosing",prt:"chosen",pst:"chose"},cling:{prt:"clung"},come:{prt:"_",pst:"came",g:"coming"},compete:{a:"competitor",g:"competing",pst:"_d"},cost:{pst:"_"},creep:{prt:"crept"},cut:{prt:"_"},deal:{pst:"_t",prt:"_t"},develop:{a:"_er",g:"_ing",pst:"_ed"},die:{g:"dying",pst:"_d"},dig:{g:"_ging",pst:"dug",prt:"dug"},dive:{prt:"_d"},do:{pst:"did",pres:"_es"},draw:{prt:"_n",pst:"drew"},dream:{prt:"_t"},drink:{prt:"drunk",pst:"drank"},drive:{g:"driving",prt:"_n",pst:"drove"},drop:{g:"_ping",pst:"_ped"},eat:{a:"_er",g:"_ing",prt:"_en",pst:"ate"},edit:{pst:"_ed",g:"_ing"},egg:{pst:"_ed"},fall:{prt:"_en",pst:"fell"},feed:{prt:"fed",pst:"fed"},feel:{a:"_er",pst:"felt"},fight:{pst:"fought",prt:"fought"},find:{pst:"found"},flee:{g:"_ing",prt:"fled"},fling:{prt:"flung"},fly:{prt:"flown",pst:"flew"},forbid:{pst:"forbade"},forget:{g:"_ing",prt:"forgotten",pst:"forgot"},forgive:{g:"forgiving",prt:"_n",pst:"forgave"},free:{a:"",g:"_ing"},freeze:{g:"freezing",prt:"frozen",pst:"froze"},get:{pst:"got",prt:"gotten"},give:{g:"giving",prt:"_n",pst:"gave"},go:{prt:"_ne",pst:"went",pres:"goes"},grow:{prt:"_n"},guide:{pst:"_d"},hang:{pst:"hung",prt:"hung"},have:{g:"having",pst:"had",prt:"had",pres:"has"},hear:{pst:"_d",prt:"_d"},hide:{prt:"hidden",pst:"hid"},hit:{prt:"_"},hold:{pst:"held",prt:"held"},hurt:{pst:"_",prt:"_"},ice:{g:"icing",pst:"_d"},imply:{pst:"implied",pres:"implies"},is:{a:"",g:"being",pst:"was",pres:"_"},keep:{prt:"kept"},kneel:{prt:"knelt"},know:{prt:"_n"},lay:{pst:"laid",prt:"laid"},lead:{pst:"led",prt:"led"},leap:{prt:"_t"},leave:{pst:"left",prt:"left"},lend:{prt:"lent"},lie:{g:"lying",pst:"lay"},light:{pst:"lit",prt:"lit"},log:{g:"_ging",pst:"_ged"},loose:{prt:"lost"},lose:{g:"losing",pst:"lost"},make:{pst:"made",prt:"made"},mean:{pst:"_t",prt:"_t"},meet:{a:"_er",g:"_ing",pst:"met",prt:"met"},miss:{pres:"_"},name:{g:"naming"},patrol:{g:"_ling",pst:"_led"},pay:{pst:"paid",prt:"paid"},prove:{prt:"_n"},puke:{g:"puking"},put:{prt:"_"},quit:{prt:"_"},read:{pst:"_",prt:"_"},ride:{prt:"ridden"},reside:{pst:"_d"},ring:{pst:"rang",prt:"rung"},rise:{fut:"will have _n",g:"rising",prt:"_n",pst:"rose",pluperf:"had _n"},rub:{g:"_bing",pst:"_bed"},run:{g:"_ning",prt:"_",pst:"ran"},say:{pst:"said",prt:"said",pres:"_s"},seat:{pst:"sat",prt:"sat"},see:{g:"_ing",prt:"_n",pst:"saw"},seek:{prt:"sought"},sell:{pst:"sold",prt:"sold"},send:{prt:"sent"},set:{prt:"_"},sew:{prt:"_n"},shake:{prt:"_n"},shave:{prt:"_d"},shed:{g:"_ding",pst:"_",pres:"_s"},shine:{pst:"shone",prt:"shone"},shoot:{pst:"shot",prt:"shot"},show:{pst:"_ed"},shut:{prt:"_"},sing:{prt:"sung",pst:"sang"},sink:{pst:"sank",pluperf:"had sunk"},sit:{pst:"sat"},ski:{pst:"_ied"},slay:{prt:"slain"},sleep:{prt:"slept"},slide:{pst:"slid",prt:"slid"},smash:{pres:"_es"},sneak:{prt:"snuck"},speak:{fut:"will have spoken",prt:"spoken",pst:"spoke",perf:"have spoken",pluperf:"had spoken"},speed:{prt:"sped"},spend:{prt:"spent"},spill:{prt:"_ed",pst:"spilt"},spin:{g:"_ning",pst:"spun",prt:"spun"},spit:{prt:"spat"},split:{prt:"_"},spread:{pst:"_"},spring:{prt:"sprung"},stand:{pst:"stood"},steal:{a:"_er",pst:"stole"},stick:{pst:"stuck"},sting:{pst:"stung"},stink:{pst:"stunk",prt:"stunk"},stream:{a:"_er"},strew:{prt:"_n"},strike:{g:"striking",pst:"struck"},suit:{a:"_er",g:"_ing",pst:"_ed"},sware:{prt:"sworn"},swear:{pst:"swore"},sweep:{prt:"swept"},swim:{g:"_ming",pst:"swam"},swing:{pst:"swung"},take:{fut:"will have _n",pst:"took",perf:"have _n",pluperf:"had _n"},teach:{pst:"taught",pres:"_es"},tear:{pst:"tore"},tell:{pst:"told"},think:{pst:"thought"},thrive:{prt:"_d"},tie:{g:"tying",pst:"_d"},undergo:{prt:"_ne"},understand:{pst:"understood"},upset:{prt:"_"},wait:{a:"_er",g:"_ing",pst:"_ed"},wake:{pst:"woke"},wear:{pst:"wore"},weave:{prt:"woven"},wed:{pst:"wed"},weep:{prt:"wept"},win:{g:"_ning",pst:"won"},wind:{prt:"wound"},withdraw:{pst:"withdrew"},wring:{prt:"wrung"},write:{g:"writing",prt:"written",pst:"wrote"}},hr=Object.keys(cr);for(let e=0;e<hr.length;e++){const t=hr[e];let r={};Object.keys(cr[t]).forEach(e=>{let a=cr[t][e];a=a.replace("_",t),r[ur[e]]=a}),cr[t]=r}var dr=cr;const gr={b:[{reg:/([^aeiou][aeiou])b$/i,repl:{pr:"$1bs",pa:"$1bbed",gr:"$1bbing"}}],d:[{reg:/(end)$/i,repl:{pr:"$1s",pa:"ent",gr:"$1ing",ar:"$1er"}},{reg:/(eed)$/i,repl:{pr:"$1s",pa:"$1ed",gr:"$1ing",ar:"$1er"}},{reg:/(ed)$/i,repl:{pr:"$1s",pa:"$1ded",ar:"$1der",gr:"$1ding"}},{reg:/([^aeiou][ou])d$/i,repl:{pr:"$1ds",pa:"$1dded",gr:"$1dding"}}],e:[{reg:/(eave)$/i,repl:{pr:"$1s",pa:"$1d",gr:"eaving",ar:"$1r"}},{reg:/(ide)$/i,repl:{pr:"$1s",pa:"ode",gr:"iding",ar:"ider"}},{reg:/(t|sh?)(ake)$/i,repl:{pr:"$1$2s",pa:"$1ook",gr:"$1aking",ar:"$1$2r"}},{reg:/w(ake)$/i,repl:{pr:"w$1s",pa:"woke",gr:"waking",ar:"w$1r"}},{reg:/m(ake)$/i,repl:{pr:"m$1s",pa:"made",gr:"making",ar:"m$1r"}},{reg:/(a[tg]|i[zn]|ur|nc|gl|is)e$/i,repl:{pr:"$1es",pa:"$1ed",gr:"$1ing"}},{reg:/([bd]l)e$/i,repl:{pr:"$1es",pa:"$1ed",gr:"$1ing"}},{reg:/(om)e$/i,repl:{pr:"$1es",pa:"ame",gr:"$1ing"}}],g:[{reg:/([^aeiou][aou])g$/i,repl:{pr:"$1gs",pa:"$1gged",gr:"$1gging"}}],h:[{reg:/(..)([cs]h)$/i,repl:{pr:"$1$2es",pa:"$1$2ed",gr:"$1$2ing"}}],k:[{reg:/(ink)$/i,repl:{pr:"$1s",pa:"unk",gr:"$1ing",ar:"$1er"}}],m:[{reg:/([^aeiou][aeiou])m$/i,repl:{pr:"$1ms",pa:"$1mmed",gr:"$1mming"}}],n:[{reg:/(en)$/i,repl:{pr:"$1s",pa:"$1ed",gr:"$1ing"}}],p:[{reg:/(e)(ep)$/i,repl:{pr:"$1$2s",pa:"$1pt",gr:"$1$2ing",ar:"$1$2er"}},{reg:/([^aeiou][aeiou])p$/i,repl:{pr:"$1ps",pa:"$1pped",gr:"$1pping"}},{reg:/([aeiu])p$/i,repl:{pr:"$1ps",pa:"$1p",gr:"$1pping"}}],r:[{reg:/([td]er)$/i,repl:{pr:"$1s",pa:"$1ed",gr:"$1ing"}},{reg:/(er)$/i,repl:{pr:"$1s",pa:"$1ed",gr:"$1ing"}}],s:[{reg:/(ish|tch|ess)$/i,repl:{pr:"$1es",pa:"$1ed",gr:"$1ing"}}],t:[{reg:/(ion|end|e[nc]t)$/i,repl:{pr:"$1s",pa:"$1ed",gr:"$1ing"}},{reg:/(.eat)$/i,repl:{pr:"$1s",pa:"$1ed",gr:"$1ing"}},{reg:/([aeiu])t$/i,repl:{pr:"$1ts",pa:"$1t",gr:"$1tting"}},{reg:/([^aeiou][aeiou])t$/i,repl:{pr:"$1ts",pa:"$1tted",gr:"$1tting"}}],w:[{reg:/(.llow)$/i,repl:{pr:"$1s",pa:"$1ed"}},{reg:/(..)(ow)$/i,repl:{pr:"$1$2s",pa:"$1ew",gr:"$1$2ing",prt:"$1$2n"}}],y:[{reg:/(i|f|rr)y$/i,repl:{pr:"$1ies",pa:"$1ied",gr:"$1ying"}}],z:[{reg:/([aeiou]zz)$/i,repl:{pr:"$1es",pa:"$1ed",gr:"$1ing"}}]},pr={pr:"PresentTense",pa:"PastTense",gr:"Gerund",prt:"Participle",ar:"Actor"},mr=function(e,t){let r={},a=Object.keys(t.repl);for(let n=0;n<a.length;n+=1){let i=a[n];r[pr[i]]=e.replace(t.reg,t.repl[i])}return r};const fr=/[bcdfghjklmnpqrstvwxz]y$/;const br=function(e=""){let t=e[e.length-1];if(!0===gr.hasOwnProperty(t))for(let r=0;r<gr[t].length;r+=1){if(!0===gr[t][r].reg.test(e))return mr(e,gr[t][r])}return{}},yr={Gerund:e=>"e"===e.charAt(e.length-1)?e.replace(/e$/,"ing"):e+"ing",PresentTense:e=>"s"===e.charAt(e.length-1)?e+"es":!0===fr.test(e)?e.slice(0,-1)+"ies":e+"s",PastTense:e=>"e"===e.charAt(e.length-1)?e+"d":"ed"===e.substr(-2)?e:!0===fr.test(e)?e.slice(0,-1)+"ied":e+"ed"};var vr=function(e="",t){let r={};return t&&t.irregulars&&!0===t.irregulars.verbs.hasOwnProperty(e)&&(r=Object.assign({},t.irregulars.verbs[e])),r=Object.assign({},br(e),r),void 0===r.Gerund&&(r.Gerund=yr.Gerund(e)),void 0===r.PastTense&&(r.PastTense=yr.PastTense(e)),void 0===r.PresentTense&&(r.PresentTense=yr.PresentTense(e)),r};const wr=[/ght$/,/nge$/,/ough$/,/ain$/,/uel$/,/[au]ll$/,/ow$/,/oud$/,/...p$/],kr=[/ary$/],Ar={nice:"nicest",late:"latest",hard:"hardest",inner:"innermost",outer:"outermost",far:"furthest",worse:"worst",bad:"worst",good:"best",big:"biggest",large:"largest"},Dr=[{reg:/y$/i,repl:"iest"},{reg:/([aeiou])t$/i,repl:"$1ttest"},{reg:/([aeou])de$/i,repl:"$1dest"},{reg:/nge$/i,repl:"ngest"},{reg:/([aeiou])te$/i,repl:"$1test"}];const $r=[/ght$/,/nge$/,/ough$/,/ain$/,/uel$/,/[au]ll$/,/ow$/,/old$/,/oud$/,/e[ae]p$/],Pr=[/ary$/,/ous$/],Er={grey:"greyer",gray:"grayer",green:"greener",yellow:"yellower",red:"redder",good:"better",well:"better",bad:"worse",sad:"sadder",big:"bigger"},Hr=[{reg:/y$/i,repl:"ier"},{reg:/([aeiou])t$/i,repl:"$1tter"},{reg:/([aeou])de$/i,repl:"$1der"},{reg:/nge$/i,repl:"nger"}];const jr={toSuperlative:function(e){if(Ar.hasOwnProperty(e))return Ar[e];for(let t=0;t<Dr.length;t++)if(Dr[t].reg.test(e))return e.replace(Dr[t].reg,Dr[t].repl);for(let t=0;t<kr.length;t++)if(!0===kr[t].test(e))return null;for(let t=0;t<wr.length;t++)if(!0===wr[t].test(e))return"e"===e.charAt(e.length-1)?e+"st":e+"est";return e+"est"},toComparative:function(e){if(Er.hasOwnProperty(e))return Er[e];for(let t=0;t<Hr.length;t++)if(!0===Hr[t].reg.test(e))return e.replace(Hr[t].reg,Hr[t].repl);for(let t=0;t<Pr.length;t++)if(!0===Pr[t].test(e))return null;for(let t=0;t<$r.length;t++)if(!0===$r[t].test(e))return e+"er";return!0===/e$/.test(e)?e+"r":e+"er"}};var Nr=function(e){let t={},r=jr.toSuperlative(e);r&&(t.Superlative=r);let a=jr.toComparative(e);return a&&(t.Comparative=a),t};const xr={a:[[/(antenn|formul|nebul|vertebr|vit)a$/i,"$1ae"],[/([ti])a$/i,"$1a"]],e:[[/(kn|l|w)ife$/i,"$1ives"],[/(hive)$/i,"$1s"],[/([m|l])ouse$/i,"$1ice"],[/([m|l])ice$/i,"$1ice"]],f:[[/^(dwar|handkerchie|hoo|scar|whar)f$/i,"$1ves"],[/^((?:ca|e|ha|(?:our|them|your)?se|she|wo)l|lea|loa|shea|thie)f$/i,"$1ves"]],i:[[/(octop|vir)i$/i,"$1i"]],m:[[/([ti])um$/i,"$1a"]],n:[[/^(oxen)$/i,"$1"]],o:[[/(al|ad|at|er|et|ed|ad)o$/i,"$1oes"]],s:[[/(ax|test)is$/i,"$1es"],[/(alias|status)$/i,"$1es"],[/sis$/i,"ses"],[/(bu)s$/i,"$1ses"],[/(sis)$/i,"ses"],[/^(?!talis|.*hu)(.*)man$/i,"$1men"],[/(octop|vir|radi|nucle|fung|cact|stimul)us$/i,"$1i"]],x:[[/(matr|vert|ind|cort)(ix|ex)$/i,"$1ices"],[/^(ox)$/i,"$1en"]],y:[[/([^aeiouy]|qu)y$/i,"$1ies"]],z:[[/(quiz)$/i,"$1zes"]]},Fr=/(x|ch|sh|s|z)$/;var Cr=function(e="",t){let r=t.irregulars.nouns;if(r.hasOwnProperty(e))return r[e];let a=function(e){let t=e[e.length-1];if(!0===xr.hasOwnProperty(t))for(let r=0;r<xr[t].length;r+=1){let a=xr[t][r][0];if(!0===a.test(e))return e.replace(a,xr[t][r][1])}return null}(e);return null!==a?a:Fr.test(e)?e+"es":e+"s"};const Br=[[/([^v])ies$/i,"$1y"],[/ises$/i,"isis"],[/(kn|[^o]l|w)ives$/i,"$1ife"],[/^((?:ca|e|ha|(?:our|them|your)?se|she|wo)l|lea|loa|shea|thie)ves$/i,"$1f"],[/^(dwar|handkerchie|hoo|scar|whar)ves$/i,"$1f"],[/(antenn|formul|nebul|vertebr|vit)ae$/i,"$1a"],[/(octop|vir|radi|nucle|fung|cact|stimul)(i)$/i,"$1us"],[/(buffal|tomat|tornad)(oes)$/i,"$1o"],[/(eas)es$/i,"$1e"],[/(..[aeiou]s)es$/i,"$1"],[/(vert|ind|cort)(ices)$/i,"$1ex"],[/(matr|append)(ices)$/i,"$1ix"],[/(x|ch|ss|sh|z|o)es$/i,"$1"],[/men$/i,"man"],[/(n)ews$/i,"$1ews"],[/([ti])a$/i,"$1um"],[/([^aeiouy]|qu)ies$/i,"$1y"],[/(s)eries$/i,"$1eries"],[/(m)ovies$/i,"$1ovie"],[/([m|l])ice$/i,"$1ouse"],[/(cris|ax|test)es$/i,"$1is"],[/(alias|status)es$/i,"$1"],[/(ss)$/i,"$1"],[/(ics)$/i,"$1"],[/s$/i,""]];var Gr=function(e,t){let r=t.irregulars.nouns,a=(n=r,Object.keys(n).reduce((e,t)=>(e[n[t]]=t,e),{}));var n;if(a.hasOwnProperty(e))return a[e];for(let t=0;t<Br.length;t++)if(!0===Br[t][0].test(e))return e=e.replace(Br[t][0],Br[t][1]);return e};var zr={Participle:[{reg:/own$/i,to:"ow"},{reg:/(.)un([g|k])$/i,to:"$1in$2"}],Actor:[{reg:/(er)er$/i,to:"$1"}],PresentTense:[{reg:/(..)(ies)$/i,to:"$1y"},{reg:/(tch|sh)es$/i,to:"$1"},{reg:/(ss|zz)es$/i,to:"$1"},{reg:/([tzlshicgrvdnkmu])es$/i,to:"$1e"},{reg:/(n[dtk]|c[kt]|[eo]n|i[nl]|er|a[ytrl])s$/i,to:"$1"},{reg:/(ow)s$/i,to:"$1"},{reg:/(op)s$/i,to:"$1"},{reg:/([eirs])ts$/i,to:"$1t"},{reg:/(ll)s$/i,to:"$1"},{reg:/(el)s$/i,to:"$1"},{reg:/(ip)es$/i,to:"$1e"},{reg:/ss$/i,to:"ss"},{reg:/s$/i,to:""}],Gerund:[{reg:/(..)(p|d|t|g){2}ing$/i,to:"$1$2"},{reg:/(ll|ss|zz)ing$/i,to:"$1"},{reg:/([^aeiou])ying$/i,to:"$1y"},{reg:/([^ae]i.)ing$/i,to:"$1e"},{reg:/(ea[dklnrtv])ing$/i,to:"$1"},{reg:/(ch|sh)ing$/i,to:"$1"},{reg:/(z)ing$/i,to:"$1e"},{reg:/(a[gdkvtc])ing$/i,to:"$1e"},{reg:/(u[rtcbn])ing$/i,to:"$1e"},{reg:/([^o]o[bdknprv])ing$/i,to:"$1e"},{reg:/([tbckg]l)ing$/i,to:"$1e"},{reg:/(c|s)ing$/i,to:"$1e"},{reg:/(..)ing$/i,to:"$1"}],PastTense:[{reg:/(ued)$/i,to:"ue"},{reg:/ea(rn|l|m)ed$/i,to:"ea$1"},{reg:/a([^aeiouy])ed$/i,to:"a$1e"},{reg:/([aeiou]zz)ed$/i,to:"$1"},{reg:/(e|i)lled$/i,to:"$1ll"},{reg:/(.)(sh|ch)ed$/i,to:"$1$2"},{reg:/(tl|gl)ed$/i,to:"$1e"},{reg:/(um?pt?)ed$/i,to:"$1"},{reg:/(ss)ed$/i,to:"$1"},{reg:/pped$/i,to:"p"},{reg:/tted$/i,to:"t"},{reg:/(..)gged$/i,to:"$1g"},{reg:/(..)lked$/i,to:"$1lk"},{reg:/([^aeiouy][aeiou])ked$/i,to:"$1ke"},{reg:/(.[aeiou])led$/i,to:"$1l"},{reg:/(..)(h|ion|n[dt]|ai.|[cs]t|pp|all|ss|tt|int|ail|ld|en|oo.|er|k|pp|w|ou.|rt|ght|rm)ed$/i,to:"$1$2"},{reg:/(.ut)ed$/i,to:"$1e"},{reg:/(.pt)ed$/i,to:"$1"},{reg:/(us)ed$/i,to:"$1e"},{reg:/(dd)ed$/i,to:"$1"},{reg:/(..[^aeiouy])ed$/i,to:"$1e"},{reg:/(..)ied$/i,to:"$1y"},{reg:/(.o)ed$/i,to:"$1o"},{reg:/(..i)ed$/i,to:"$1"},{reg:/(.a[^aeiou])ed$/i,to:"$1"},{reg:/([aeiou][^aeiou])ed$/i,to:"$1e"},{reg:/([rl])ew$/i,to:"$1ow"},{reg:/([pl])t$/i,to:"$1t"}]};let Ir={Gerund:["ing"],Actor:["erer"],Infinitive:["ate","ize","tion","rify","then","ress","ify","age","nce","ect","ise","ine","ish","ace","ash","ure","tch","end","ack","and","ute","ade","ock","ite","ase","ose","use","ive","int","nge","lay","est","ain","ant","ent","eed","er","le","own","unk","ung","en"],PastTense:["ed","lt","nt","pt","ew","ld"],PresentTense:["rks","cks","nks","ngs","mps","tes","zes","ers","les","acks","ends","ands","ocks","lays","eads","lls","els","ils","ows","nds","ays","ams","ars","ops","ffs","als","urs","lds","ews","ips","es","ts","ns"]};Ir=Object.keys(Ir).reduce((e,t)=>(Ir[t].forEach(r=>e[r]=t),e),{});const Or=zr,Tr=Ir;const Vr=Qt,Mr=sr,Jr=lr,Lr=St,Sr={nouns:{addendum:"addenda",alga:"algae",alumna:"alumnae",alumnus:"alumni",analysis:"analyses",antenna:"antennae",appendix:"appendices",avocado:"avocados",axis:"axes",bacillus:"bacilli",barracks:"barracks",beau:"beaux",bus:"buses",cactus:"cacti",chateau:"chateaux",child:"children",circus:"circuses",clothes:"clothes",corpus:"corpora",criterion:"criteria",curriculum:"curricula",database:"databases",deer:"deer",diagnosis:"diagnoses",echo:"echoes",embargo:"embargoes",epoch:"epochs",foot:"feet",formula:"formulae",fungus:"fungi",genus:"genera",goose:"geese",halo:"halos",hippopotamus:"hippopotami",index:"indices",larva:"larvae",leaf:"leaves",libretto:"libretti",loaf:"loaves",man:"men",matrix:"matrices",memorandum:"memoranda",modulus:"moduli",mosquito:"mosquitoes",mouse:"mice",nebula:"nebulae",nucleus:"nuclei",octopus:"octopi",opus:"opera",ovum:"ova",ox:"oxen",parenthesis:"parentheses",person:"people",phenomenon:"phenomena",prognosis:"prognoses",quiz:"quizzes",radius:"radii",referendum:"referenda",rodeo:"rodeos",sex:"sexes",shoe:"shoes",sombrero:"sombreros",stimulus:"stimuli",stomach:"stomachs",syllabus:"syllabi",synopsis:"synopses",tableau:"tableaux",thesis:"theses",thief:"thieves",tooth:"teeth",tornado:"tornados",tuxedo:"tuxedos",vertebra:"vertebrae"},verbs:dr},_r={conjugate:vr,adjectives:Nr,toPlural:Cr,toSingular:Gr,toInfinitive:function(e,t,r){if(!e)return"";if(!0===t.words.hasOwnProperty(e)){let r=t.irregulars.verbs,a=Object.keys(r);for(let t=0;t<a.length;t++){let n=Object.keys(r[a[t]]);for(let i=0;i<n.length;i++)if(e===r[a[t]][n[i]])return a[t]}}if((r=r||function(e){let t=e.substr(e.length-3);if(!0===Tr.hasOwnProperty(t))return Tr[t];let r=e.substr(e.length-2);return!0===Tr.hasOwnProperty(r)?Tr[r]:"s"===e.substr(e.length-1)?"PresentTense":null}(e))&&Or[r])for(let t=0;t<Or[r].length;t++){const a=Or[r][t];if(!0===a.reg.test(e))return e.replace(a.reg,a.to)}return e}};let Kr=!1;class qr{constructor(){Object.defineProperty(this,"words",{enumerable:!1,value:{},writable:!0}),Object.defineProperty(this,"hasCompound",{enumerable:!1,value:{},writable:!0}),Object.defineProperty(this,"irregulars",{enumerable:!1,value:Sr,writable:!0}),Object.defineProperty(this,"tags",{enumerable:!1,value:Object.assign({},Vr),writable:!0}),Object.defineProperty(this,"transforms",{enumerable:!1,value:_r,writable:!0}),Object.defineProperty(this,"taggers",{enumerable:!1,value:[],writable:!0}),Object.defineProperty(this,"cache",{enumerable:!1,value:{abbreviations:{}}}),this.words=Mr.buildOut(this),Jr(this)}verbose(e){return Kr=e,this}isVerbose(){return Kr}addWords(e){let t={};Object.keys(e).forEach(r=>{let a=e[r];r=r.toLowerCase().trim(),t[r]=a}),Mr.addWords(t,this.words,this)}addConjugations(e){return Object.assign(this.irregulars.verbs,e),this}addPlurals(e){return Object.assign(this.irregulars.nouns,e),this}addTags(e){return e=Object.assign({},e),this.tags=Object.assign(this.tags,e),this.tags=Lr(this.tags),this}postProcess(e){return this.taggers.push(e),this}stats(){return{words:Object.keys(this.words).length,plurals:Object.keys(this.irregulars.nouns).length,conjugations:Object.keys(this.irregulars.verbs).length,compounds:Object.keys(this.hasCompound).length,postProcessors:this.taggers.length}}}const Wr=function(e){return JSON.parse(JSON.stringify(e))};qr.prototype.clone=function(){let e=new qr;return e.words=Object.assign({},this.words),e.hasCompound=Object.assign({},this.hasCompound),e.irregulars=Wr(this.irregulars),e.tags=Wr(this.tags),e.transforms=this.transforms,e.taggers=this.taggers,e};var Rr=qr,Ur={};!function(e){e.all=function(){return this.parents()[0]||this},e.parent=function(){return this.from?this.from:this},e.parents=function(e){let t=[];const r=function(e){e.from&&(t.push(e.from),r(e.from))};return r(this),t=t.reverse(),"number"==typeof e?t[e]:t},e.clone=function(e){let t=this.list.map(t=>t.clone(e));return this.buildFrom(t)},e.wordCount=function(){return this.list.reduce((e,t)=>e+=t.wordCount(),0)},e.wordcount=e.wordCount}(Ur);var Qr={};!function(e){e.first=function(e){return void 0===e?this.get(0):this.slice(0,e)},e.last=function(e){if(void 0===e)return this.get(this.list.length-1);let t=this.list.length;return this.slice(t-e,t)},e.slice=function(e,t){let r=this.list.slice(e,t);return this.buildFrom(r)},e.eq=function(e){let t=this.list[e];return void 0===t?this.buildFrom([]):this.buildFrom([t])},e.get=e.eq,e.firstTerms=function(){return this.match("^.")},e.firstTerm=e.firstTerms,e.lastTerms=function(){return this.match(".$")},e.lastTerm=e.lastTerms,e.termList=function(e){let t=[];for(let r=0;r<this.list.length;r++){let a=this.list[r].terms();for(let r=0;r<a.length;r++)if(t.push(a[r]),void 0!==e&&void 0!==t[e])return t[e]}return t};e.groups=function(e){return void 0===e?function(e){let t={};const r={};for(let t=0;t<e.list.length;t++){const a=e.list[t],n=Object.keys(a.groups).map(e=>a.groups[e]);for(let e=0;e<n.length;e++){const{group:t,start:i,length:o}=n[e];r[t]||(r[t]=[]),r[t].push(a.buildFrom(i,o))}}const a=Object.keys(r);for(let n=0;n<a.length;n++){const i=a[n];t[i]=e.buildFrom(r[i])}return t}(this):("number"==typeof e&&(e=String(e)),function(e,t){const r=[];for(let a=0;a<e.list.length;a++){const n=e.list[a];let i=Object.keys(n.groups);i=i.filter(e=>n.groups[e].group===t),i.forEach(e=>{r.push(n.buildFrom(n.groups[e].start,n.groups[e].length))})}return e.buildFrom(r)}(this,e)||this.buildFrom([]))},e.group=e.groups,e.sentences=function(e){let t=[];return this.list.forEach(e=>{t.push(e.fullSentence())}),"number"==typeof e?this.buildFrom([t[e]]):this.buildFrom(t)},e.sentence=e.sentences}(Qr);var Zr={};var Xr=function(e,t){if(e._cache&&!0===e._cache.set){let{words:r,tags:a}=function(e){let t=[],r=[];return e.forEach(e=>{!0!==e.optional&&!0!==e.negative&&(void 0!==e.tag&&t.push(e.tag),void 0!==e.word&&r.push(e.word))}),{tags:t,words:r}}(t);for(let t=0;t<r.length;t++)if(void 0===e._cache.words[r[t]])return!1;for(let t=0;t<a.length;t++)if(void 0===e._cache.tags[a[t]])return!1}return!0};!function(e){const t=_e,r=Xr;e.match=function(e,a={}){"string"!=typeof a&&"number"!=typeof a&&null!==a||(a={group:a});let n=t(e,a);if(0===n.length)return this.buildFrom([]);if(!1===r(this,n))return this.buildFrom([]);let i=this.list.reduce((e,t)=>e.concat(t.match(n)),[]);return void 0!==a.group&&null!==a.group&&""!==a.group?this.buildFrom(i).groups(a.group):this.buildFrom(i)},e.not=function(e,a={}){let n=t(e,a);if(0===n.length||!1===r(this,n))return this;let i=this.list.reduce((e,t)=>e.concat(t.not(n)),[]);return this.buildFrom(i)},e.matchOne=function(e,a={}){let n=t(e,a);if(!1===r(this,n))return this.buildFrom([]);for(let e=0;e<this.list.length;e++){let t=this.list[e].match(n,!0);return this.buildFrom(t)}return this.buildFrom([])},e.if=function(e,a={}){let n=t(e,a);if(!1===r(this,n))return this.buildFrom([]);let i=this.list.filter(e=>!0===e.has(n));return this.buildFrom(i)},e.ifNo=function(e,r={}){let a=t(e,r),n=this.list.filter(e=>!1===e.has(a));return this.buildFrom(n)},e.has=function(e,a={}){let n=t(e,a);return!1!==r(this,n)&&this.list.some(e=>!0===e.has(n))},e.lookAhead=function(e,r={}){e||(e=".*");let a=t(e,r),n=[];return this.list.forEach(e=>{n=n.concat(e.lookAhead(a))}),n=n.filter(e=>e),this.buildFrom(n)},e.lookAfter=e.lookAhead,e.lookBehind=function(e,r={}){e||(e=".*");let a=t(e,r),n=[];return this.list.forEach(e=>{n=n.concat(e.lookBehind(a))}),n=n.filter(e=>e),this.buildFrom(n)},e.lookBefore=e.lookBehind,e.before=function(e,r={}){let a=t(e,r),n=this.if(a).list.map(e=>{let t=e.terms().map(e=>e.id),r=e.match(a)[0],n=t.indexOf(r.start);return 0===n||-1===n?null:e.buildFrom(e.start,n)});return n=n.filter(e=>null!==e),this.buildFrom(n)},e.after=function(e,r={}){let a=t(e,r),n=this.if(a).list.map(e=>{let t=e.terms(),r=t.map(e=>e.id),n=e.match(a)[0],i=r.indexOf(n.start);if(-1===i||!t[i+n.length])return null;let o=t[i+n.length].id,s=e.length-i-n.length;return e.buildFrom(o,s)});return n=n.filter(e=>null!==e),this.buildFrom(n)},e.hasAfter=function(e,t={}){return this.filter(r=>r.lookAfter(e,t).found)},e.hasBefore=function(e,t={}){return this.filter(r=>r.lookBefore(e,t).found)}}(Zr);var Yr={};const ea=function(e,t,r,a){let n=[];"string"==typeof e&&(n=e.split(" ")),t.list.forEach(i=>{let o=i.terms();!0===r&&(o=o.filter(r=>r.canBe(e,t.world))),o.forEach((r,i)=>{n.length>1?n[i]&&"."!==n[i]&&r.tag(n[i],a,t.world):r.tag(e,a,t.world)})})};Yr.tag=function(e,t){return e?(ea(e,this,!1,t),this):this},Yr.tagSafe=function(e,t){return e?(ea(e,this,!0,t),this):this},Yr.unTag=function(e,t){return this.list.forEach(r=>{r.terms().forEach(r=>r.unTag(e,t,this.world))}),this},Yr.canBe=function(e){if(!e)return this;let t=this.world,r=this.list.reduce((r,a)=>r.concat(a.canBe(e,t)),[]);return this.buildFrom(r)};var ta={map:function(e){if(!e)return this;let t=this.list.map((t,r)=>{let a=this.buildFrom([t]);a.from=null;let n=e(a,r);return n&&n.list&&n.list[0]?n.list[0]:n});return t=t.filter(e=>e),0===t.length?this.buildFrom(t):"object"!=typeof t[0]||"Phrase"!==t[0].isA?t:this.buildFrom(t)},forEach:function(e,t){return e?(this.list.forEach((r,a)=>{let n=this.buildFrom([r]);!0===t&&(n.from=null),e(n,a)}),this):this},filter:function(e){if(!e)return this;let t=this.list.filter((t,r)=>{let a=this.buildFrom([t]);return a.from=null,e(a,r)});return this.buildFrom(t)},find:function(e){if(!e)return this;let t=this.list.find((t,r)=>{let a=this.buildFrom([t]);return a.from=null,e(a,r)});return t?this.buildFrom([t]):void 0},some:function(e){return e?this.list.some((t,r)=>{let a=this.buildFrom([t]);return a.from=null,e(a,r)}):this},random:function(e){if(!this.found)return this;let t=Math.floor(Math.random()*this.list.length);if(void 0===e){let e=[this.list[t]];return this.buildFrom(e)}return t+e>this.length&&(t=this.length-e,t=t<0?0:t),this.slice(t,t+e)}},ra={};var aa=function(e,t,r){let a=function(e,t=[]){let r={};return e.forEach((e,a)=>{let n=!0;void 0!==t[a]&&(n=t[a]);let i=function(e){return e.split(/[ -]/g)}(e=(e=(e||"").toLowerCase()).replace(/[,;.!?]+$/,"")).map(e=>e.trim());r[i[0]]=r[i[0]]||{},1===i.length?r[i[0]].value=n:(r[i[0]].more=r[i[0]].more||[],r[i[0]].more.push({rest:i.slice(1),value:n}))}),r}(e,t),n=[];for(let e=0;e<r.list.length;e++){const t=r.list[e];let i=t.terms().map(e=>e.reduced);for(let e=0;e<i.length;e++)void 0!==a[i[e]]&&(void 0!==a[i[e]].more&&a[i[e]].more.forEach(r=>{if(void 0===i[e+r.rest.length])return;!0===r.rest.every((t,r)=>t===i[e+r+1])&&n.push({id:t.terms()[e].id,value:r.value,length:r.rest.length+1})}),void 0!==a[i[e]].value&&n.push({id:t.terms()[e].id,value:a[i[e]].value,length:1}))}return n};!function(e){const t=aa;e.lookup=function(e){let r=[],a=(n=e)&&"[object Object]"===Object.prototype.toString.call(n);var n;!0===a&&(e=Object.keys(e).map(t=>(r.push(e[t]),t))),"string"==typeof e&&(e=[e]),!0!==this._cache.set&&this.cache();let i=t(e,r,this),o=this.list[0];if(!0===a){let e={};return i.forEach(t=>{e[t.value]=e[t.value]||[],e[t.value].push(o.buildFrom(t.id,t.length))}),Object.keys(e).forEach(t=>{e[t]=this.buildFrom(e[t])}),e}return i=i.map(e=>o.buildFrom(e.id,e.length)),this.buildFrom(i)},e.lookUp=e.lookup}(ra);var na={cache:function(e){e=e||{};let t={},r={};return this._cache.words=t,this._cache.tags=r,this._cache.set=!0,this.list.forEach((a,n)=>{a.cache=a.cache||{},a.terms().forEach(a=>{t[a.reduced]&&!t.hasOwnProperty(a.reduced)||(t[a.reduced]=t[a.reduced]||[],t[a.reduced].push(n),Object.keys(a.tags).forEach(e=>{r[e]=r[e]||[],r[e].push(n)}),e.root&&(a.setRoot(this.world),t[a.root]=[n]))})}),this},uncache:function(){return this._cache={},this.list.forEach(e=>{e.cache={}}),this.parents().forEach(e=>{e._cache={},e.list.forEach(e=>{e.cache={}})}),this}},ia={};const oa=xt;ia.replaceWith=function(e,t={}){return e?(!0===t&&(t={keepTags:!0}),!1===t&&(t={keepTags:!1}),t=t||{},this.uncache(),this.list.forEach(r=>{let a,n=e;if("function"==typeof e&&(n=e(r)),n&&"object"==typeof n&&"Doc"===n.isA)a=n.list,this.pool().merge(n.pool());else{if("string"!=typeof n)return;{!1!==t.keepCase&&r.terms(0).isTitleCase()&&(n=(i=n).charAt(0).toUpperCase()+i.substr(1)),a=oa(n,this.world,this.pool());let e=this.buildFrom(a);e.tagger(),a=e.list}}var i;if(!0===t.keepTags){let e=r.json({terms:{tags:!0}}).terms;a[0].terms().forEach((t,r)=>{e[r]&&t.tagSafe(e[r].tags,"keptTag",this.world)})}r.replace(a[0],this)}),this):this.delete()},ia.replace=function(e,t,r){return void 0===t?this.replaceWith(e,r):(this.match(e).replaceWith(t,r),this)};var sa={};!function(e){const t=xt,r=function(e){return e&&"[object Object]"===Object.prototype.toString.call(e)},a=function(e,r){let a=t(e,r.world)[0],n=r.buildFrom([a]);return n.tagger(),r.list=n.list,r};e.append=function(e=""){return e?this.found?(this.uncache(),this.list.forEach(a=>{let n;r(e)&&"Doc"===e.isA?n=e.list[0].clone():"string"==typeof e&&(n=t(e,this.world,this.pool())[0]),this.buildFrom([n]).tagger(),a.append(n,this)}),this):a(e,this):this},e.insertAfter=e.append,e.insertAt=e.append,e.prepend=function(e){return e?this.found?(this.uncache(),this.list.forEach(a=>{let n;r(e)&&"Doc"===e.isA?n=e.list[0].clone():"string"==typeof e&&(n=t(e,this.world,this.pool())[0]),this.buildFrom([n]).tagger(),a.prepend(n,this)}),this):a(e,this):this},e.insertBefore=e.prepend,e.concat=function(){this.uncache();let e=this.list.slice(0);for(let r=0;r<arguments.length;r++){let a=arguments[r];if("string"==typeof a){let r=t(a,this.world);e=e.concat(r)}else"Doc"===a.isA?e=e.concat(a.list):"Phrase"===a.isA&&e.push(a)}return this.buildFrom(e)},e.delete=function(e){this.uncache();let t=this;return e&&(t=this.match(e)),t.list.forEach(e=>e.delete(this)),this},e.remove=e.delete}(sa);var la={};const ua={clean:!0,reduced:!0,root:!0};la.text=function(e){e=e||{};let t=!1;0===this.parents().length&&(t=!0),("root"===e||"object"==typeof e&&e.root)&&this.list.forEach(e=>{e.terms().forEach(e=>{null===e.root&&e.setRoot(this.world)})});let r=this.list.reduce((r,a,n)=>{const i=!t&&0===n,o=!t&&n===this.list.length-1;return r+a.text(e,i,o)},"");return!0!==ua[e]&&!0!==e.reduced&&!0!==e.clean&&!0!==e.root||(r=r.trim()),r};var ca={};var ha=function(e,t,r){let a=function(e){let t=0,r=0,a={};return e.termList().forEach(e=>{a[e.id]={index:r,start:t+e.pre.length,length:e.text.length},t+=e.pre.length+e.text.length+e.post.length,r+=1}),a}(e.all());(r.terms.index||r.index)&&t.forEach(e=>{e.terms.forEach(e=>{e.index=a[e.id].index}),e.index=e.terms[0].index}),(r.terms.offset||r.offset)&&t.forEach(e=>{e.terms.forEach(e=>{e.offset=a[e.id]||{}}),e.offset={index:e.terms[0].offset.index,start:e.terms[0].offset.start-e.text.indexOf(e.terms[0].text),length:e.text.length}})};!function(e){const t=ha,r={text:!0,terms:!0,trim:!0};e.json=function(e={}){if("number"==typeof e&&this.list[e])return this.list[e].json(r);!0===(e=function(e){return(e=Object.assign({},r,e)).unique&&(e.reduced=!0),e.offset&&(e.text=!0,e.terms&&!0!==e.terms||(e.terms={}),e.terms.offset=!0),(e.index||e.terms.index)&&(e.terms=!0===e.terms?{}:e.terms,e.terms.id=!0),e}(e)).root&&this.list.forEach(e=>{e.terms().forEach(e=>{null===e.root&&e.setRoot(this.world)})});let a=this.list.map(t=>t.json(e,this.world));if((e.terms.offset||e.offset||e.terms.index||e.index)&&t(this,a,e),e.frequency||e.freq||e.count){let e={};this.list.forEach(t=>{let r=t.text("reduced");e[r]=e[r]||0,e[r]+=1}),this.list.forEach((t,r)=>{a[r].count=e[t.text("reduced")]})}if(e.unique){let e={};a=a.filter(t=>!0!==e[t.reduced]&&(e[t.reduced]=!0,!0))}return a},e.data=e.json}(ca);var da={},ga={exports:{}};!function(e){const t="[0m",r=function(e,t){for(e=e.toString();e.length<t;)e+=" ";return e};const a={green:"#7f9c6c",red:"#914045",blue:"#6699cc",magenta:"#6D5685",cyan:"#2D85A8",yellow:"#e6d7b3",black:"#303b50"},n={green:function(e){return"[32m"+e+t},red:function(e){return"[31m"+e+t},blue:function(e){return"[34m"+e+t},magenta:function(e){return"[35m"+e+t},cyan:function(e){return"[36m"+e+t},yellow:function(e){return"[33m"+e+t},black:function(e){return"[30m"+e+t}};ga.exports=function(e){return"undefined"!=typeof window&&window.document?(function(e){let t=e.world.tags;e.list.forEach(e=>{console.log('\n%c"'+e.text()+'"',"color: #e6d7b3;"),e.terms().forEach(e=>{let n=Object.keys(e.tags),i=e.text||"-";e.implicit&&(i="["+e.implicit+"]");let o="'"+i+"'";o=r(o,8);let s=n.find(e=>t[e]&&t[e].color),l="steelblue";t[s]&&(l=t[s].color,l=a[l]),console.log(`   ${o}  -  %c${n.join(", ")}`,`color: ${l||"steelblue"};`)})})}(e),e):(console.log(n.blue("=====")),e.list.forEach(t=>{console.log(n.blue("  -----")),t.terms().forEach(t=>{let a=Object.keys(t.tags),i=t.text||"-";t.implicit&&(i="["+t.implicit+"]"),i=n.yellow(i);let o="'"+i+"'";o=r(o,18);let s=n.blue("  ｜ ")+o+"  - "+function(e,t){return(e=e.map(e=>{if(!t.tags.hasOwnProperty(e))return e;const r=t.tags[e].color||"blue";return n[r](e)})).join(", ")}(a,e.world);console.log(s)})}),console.log(""),e)}}();const pa=ga.exports,ma=function(e){let t=e.json({text:!1,terms:!1,reduced:!0}),r={};t.forEach(e=>{r[e.reduced]||(e.count=0,r[e.reduced]=e),r[e.reduced].count+=1});let a=Object.keys(r).map(e=>r[e]);return a.sort((e,t)=>e.count>t.count?-1:e.count<t.count?1:0),a};da.debug=function(){return pa(this),this},da.out=function(e){if("text"===e)return this.text();if("normal"===e)return this.text("normal");if("json"===e)return this.json();if("offset"===e||"offsets"===e)return this.json({offset:!0});if("array"===e)return this.json({terms:!1}).map(e=>e.text).filter(e=>e);if("freq"===e||"frequency"===e)return ma(this);if("terms"===e){let e=[];return this.json({text:!1,terms:{text:!0}}).forEach(t=>{let r=t.terms.map(e=>e.text);r=r.filter(e=>e),e=e.concat(r)}),e}return"tags"===e?this.list.map(e=>e.terms().reduce((e,t)=>(e[t.clean||t.implicit]=Object.keys(t.tags),e),{})):"debug"===e?(pa(this),this):this.text()};var fa={};const ba={alpha:(e,t)=>{let r=e.text("clean"),a=t.text("clean");return r<a?-1:r>a?1:0},length:(e,t)=>{let r=e.text().trim().length,a=t.text().trim().length;return r<a?1:r>a?-1:0},wordCount:(e,t)=>{let r=e.wordCount(),a=t.wordCount();return r<a?1:r>a?-1:0}};ba.alphabetical=ba.alpha,ba.wordcount=ba.wordCount;const ya={index:!0,sequence:!0,seq:!0,sequential:!0,chron:!0,chronological:!0};fa.sort=function(e){return"freq"===(e=e||"alpha")||"frequency"===e||"topk"===e?function(e){let t={};const r={case:!0,punctuation:!1,whitespace:!0,unicode:!0};return e.list.forEach(e=>{let a=e.text(r);t[a]=t[a]||0,t[a]+=1}),e.list.sort((e,a)=>{let n=t[e.text(r)],i=t[a.text(r)];return n<i?1:n>i?-1:0}),e}(this):ya.hasOwnProperty(e)?function(e){let t={};return e.json({terms:{offset:!0}}).forEach(e=>{t[e.terms[0].id]=e.terms[0].offset.start}),e.list=e.list.sort((e,r)=>t[e.start]>t[r.start]?1:t[e.start]<t[r.start]?-1:0),e}(this):"function"==typeof(e=ba[e]||e)?(this.list=this.list.sort(e),this):this},fa.reverse=function(){let e=[].concat(this.list);return e=e.reverse(),this.buildFrom(e)},fa.unique=function(){let e=[].concat(this.list),t={};return e=e.filter(e=>{let r=e.text("reduced").trim()||e.text("implicit").trim();return!0!==t.hasOwnProperty(r)&&(t[r]=!0,!0)}),this.buildFrom(e)};var va={};const wa=n,ka=/[\[\]{}⟨⟩:,،、‒–—―…‹›«»‐\-;\/⁄·*\•^†‡°¡¿※№÷×ºª%‰=‱¶§~|‖¦©℗®℠™¤₳฿]/g,Aa=/['‘’“”"′″‴]+/g;const Da={whitespace:function(e){let t=e.list.map(e=>e.terms());t.forEach((e,r)=>{e.forEach((a,n)=>{!0!==a.hasDash()?(a.pre=a.pre.replace(/\s/g,""),a.post=a.post.replace(/\s/g,""),(e.length-1!==n||t[r+1])&&(a.implicit&&!0===Boolean(a.text)||!0!==a.hasHyphen()&&(a.post+=" "))):a.post=" - "})})},punctuation:function(e){e.forEach(e=>{!0===e.hasHyphen()&&(e.post=" "),e.pre=e.pre.replace(ka,""),e.post=e.post.replace(ka,""),e.post=e.post.replace(/\.\.\./,""),!0===/!/.test(e.post)&&(e.post=e.post.replace(/!/g,""),e.post="!"+e.post),!0===/\?/.test(e.post)&&(e.post=e.post.replace(/[\?!]*/,""),e.post="?"+e.post)})},unicode:function(e){e.forEach(e=>{!0!==e.isImplicit()&&(e.text=wa(e.text))})},quotations:function(e){e.forEach(e=>{e.post=e.post.replace(Aa,""),e.pre=e.pre.replace(Aa,"")})},adverbs:function(e){e.match("#Adverb").not("(not|nary|seldom|never|barely|almost|basically|so)").remove()},abbreviations:function(e){e.list.forEach(e=>{let t=e.terms();t.forEach((e,r)=>{!0===e.tags.Abbreviation&&t[r+1]&&(e.post=e.post.replace(/^\./,""))})})}},$a={whitespace:!0,unicode:!0,punctuation:!0,emoji:!0,acronyms:!0,abbreviations:!0,case:!1,contractions:!1,parentheses:!1,quotations:!1,adverbs:!1,possessives:!1,verbs:!1,nouns:!1,honorifics:!1},Pa={light:{},medium:{case:!0,contractions:!0,parentheses:!0,quotations:!0,adverbs:!0}};Pa.heavy=Object.assign({},Pa.medium,{possessives:!0,verbs:!0,nouns:!0,honorifics:!0}),va.normalize=function(e){"string"==typeof(e=e||{})&&(e=Pa[e]||{}),e=Object.assign({},$a,e),this.uncache();let t=this.termList();return e.case&&this.toLowerCase(),e.whitespace&&Da.whitespace(this),e.unicode&&Da.unicode(t),e.punctuation&&Da.punctuation(t),e.emoji&&this.remove("(#Emoji|#Emoticon)"),e.acronyms&&this.acronyms().strip(),e.abbreviations&&Da.abbreviations(this),(e.contraction||e.contractions)&&this.contractions().expand(),e.parentheses&&this.parentheses().unwrap(),(e.quotations||e.quotes)&&Da.quotations(t),e.adverbs&&Da.adverbs(this),(e.possessive||e.possessives)&&this.possessives().strip(),e.verbs&&this.verbs().toInfinitive(),(e.nouns||e.plurals)&&this.nouns().toSingular(),e.honorifics&&this.remove("#Honorific"),this};var Ea={};!function(e){const t=_e;e.splitOn=function(e){if(!e){return this.parent().splitOn(this)}let r=t(e),a=[];return this.list.forEach(e=>{let t=e.match(r);if(0===t.length)return void a.push(e);let n=e;t.forEach(e=>{let t=n.splitOn(e);t.before&&a.push(t.before),t.match&&a.push(t.match),n=t.after}),n&&a.push(n)}),this.buildFrom(a)},e.splitAfter=function(e){if(!e){return this.parent().splitAfter(this)}let r=t(e),a=[];return this.list.forEach(e=>{let t=e.match(r);if(0===t.length)return void a.push(e);let n=e;t.forEach(e=>{let t=n.splitOn(e);t.before&&t.match?(t.before.length+=t.match.length,a.push(t.before)):t.match&&a.push(t.match),n=t.after}),n&&a.push(n)}),this.buildFrom(a)},e.split=e.splitAfter,e.splitBefore=function(e){if(!e){return this.parent().splitBefore(this)}let r=t(e),a=[];return this.list.forEach(e=>{let t=e.match(r);if(0===t.length)return void a.push(e);let n=e;t.forEach(e=>{let t=n.splitOn(e);t.before&&a.push(t.before),t.match&&t.after&&(t.match.length+=t.after.length),n=t.match}),n&&a.push(n)}),this.buildFrom(a)},e.segment=function(e,t){e=e||{},t=t||{text:!0};let r=this,a=Object.keys(e);return a.forEach(e=>{r=r.splitOn(e)}),r.list.forEach(t=>{for(let r=0;r<a.length;r+=1)if(t.has(a[r]))return void(t.segment=e[a[r]])}),r.list.map(e=>{let r=e.json(t);return r.segment=e.segment||null,r})}}(Ea);var Ha={};const ja=function(e,t){let r=e.world;return e.list.forEach(e=>{e.terms().forEach(e=>e[t](r))}),e};Ha.toLowerCase=function(){return ja(this,"toLowerCase")},Ha.toUpperCase=function(){return ja(this,"toUpperCase")},Ha.toTitleCase=function(){return ja(this,"toTitleCase")},Ha.toCamelCase=function(){return this.list.forEach(e=>{let t=e.terms();t.forEach((e,r)=>{0!==r&&e.toTitleCase(),r!==t.length-1&&(e.post="")})}),this};var Na={};!function(e){e.pre=function(e,t){return void 0===e?this.list[0].terms(0).pre:(this.list.forEach(r=>{let a=r.terms(0);!0===t?a.pre+=e:a.pre=e}),this)},e.post=function(e,t){return void 0===e?this.list.map(e=>{let t=e.terms();return t[t.length-1].post}):(this.list.forEach(r=>{let a=r.terms(),n=a[a.length-1];!0===t?n.post+=e:n.post=e}),this)},e.trim=function(){return this.list=this.list.map(e=>e.trim()),this},e.hyphenate=function(){return this.list.forEach(e=>{let t=e.terms();t.forEach((e,r)=>{0!==r&&(e.pre=""),t[r+1]&&(e.post="-")})}),this},e.dehyphenate=function(){const e=/(-|–|—)/;return this.list.forEach(t=>{t.terms().forEach(t=>{e.test(t.post)&&(t.post=" ")})}),this},e.deHyphenate=e.dehyphenate,e.toQuotations=function(e,t){return e=e||'"',t=t||'"',this.list.forEach(r=>{let a=r.terms();a[0].pre=e+a[0].pre;let n=a[a.length-1];n.post=t+n.post}),this},e.toQuotation=e.toQuotations,e.toParentheses=function(e,t){return e=e||"(",t=t||")",this.list.forEach(r=>{let a=r.terms();a[0].pre=e+a[0].pre;let n=a[a.length-1];n.post=t+n.post}),this}}(Na);var xa={join:function(e){this.uncache();let t=this.list[0],r=t.length,a={};for(let r=1;r<this.list.length;r++){const n=this.list[r];a[n.start]=!0;let i=t.lastTerm();e&&(i.post+=e),i.next=n.start,n.terms(0).prev=i.id,t.length+=n.length,t.cache={}}let n=t.length-r;return this.parents().forEach(e=>{e.list.forEach(e=>{let r=e.terms();for(let a=0;a<r.length;a++)if(r[a].id===t.start){e.length+=n;break}e.cache={}}),e.list=e.list.filter(e=>!0!==a[e.start])}),this.buildFrom([t])}},Fa={};const Ca=/[,\)"';:\-–—\.…]/,Ba=function(e,t){if(!e.found)return;let r=e.termList();for(let e=0;e<r.length-1;e++){const t=r[e];if(Ca.test(t.post))return}r.forEach(e=>{e.implicit=e.clean}),r[0].text+=t,r.slice(1).forEach(e=>{e.text=""});for(let e=0;e<r.length-1;e++){const t=r[e];t.post=t.post.replace(/ /,"")}};Fa.contract=function(){let e=this.not("@hasContraction"),t=e.match("(we|they|you) are");return Ba(t,"'re"),t=e.match("(he|she|they|it|we|you) will"),Ba(t,"'ll"),t=e.match("(he|she|they|it|we) is"),Ba(t,"'s"),t=e.match("#Person is"),Ba(t,"'s"),t=e.match("#Person would"),Ba(t,"'d"),t=e.match("(is|was|had|would|should|could|do|does|have|has|can) not"),Ba(t,"n't"),t=e.match("(i|we|they) have"),Ba(t,"'ve"),t=e.match("(would|should|could) have"),Ba(t,"'ve"),t=e.match("i am"),Ba(t,"'m"),t=e.match("going to"),this};var Ga=Object.assign({},Ur,Qr,Zr,Yr,ta,ra,na,ia,sa,la,ca,da,fa,va,Ea,Ha,Na,xa,Fa);let za={};[["terms","."],["hyphenated","@hasHyphen ."],["adjectives","#Adjective"],["hashTags","#HashTag"],["emails","#Email"],["emoji","#Emoji"],["emoticons","#Emoticon"],["atMentions","#AtMention"],["urls","#Url"],["adverbs","#Adverb"],["pronouns","#Pronoun"],["conjunctions","#Conjunction"],["prepositions","#Preposition"]].forEach(e=>{za[e[0]]=function(t){let r=this.match(e[1]);return"number"==typeof t&&(r=r.get(t)),r}}),za.emojis=za.emoji,za.atmentions=za.atMentions,za.words=za.terms,za.phoneNumbers=function(e){let t=this.splitAfter("@hasComma");return t=t.match("#PhoneNumber+"),"number"==typeof e&&(t=t.get(e)),t},za.money=function(e){let t=this.match("#Money #Currency?");return"number"==typeof e&&(t=t.get(e)),t},za.places=function(e){let t=this.match("(#City && @hasComma) (#Region|#Country)"),r=this.not(t).splitAfter("@hasComma");return r=r.concat(t),r.sort("index"),r=r.match("#Place+"),"number"==typeof e&&(r=r.get(e)),r},za.organizations=function(e){let t=this.clauses();return t=t.match("#Organization+"),"number"==typeof e&&(t=t.get(e)),t},za.entities=function(e){let t=this.clauses(),r=t.people();r=r.concat(t.places()),r=r.concat(t.organizations());return r=r.not(["someone","man","woman","mother","brother","sister","father"]),r.sort("sequence"),"number"==typeof e&&(r=r.get(e)),r},za.things=za.entities,za.topics=za.entities;var Ia=za;const Oa=/^(under|over)-?.{3}/,Ta=function(e,t,r){let a=r.words,n=e[t].reduced+" "+e[t+1].reduced;return void 0!==a[n]&&!0===a.hasOwnProperty(n)?(e[t].tag(a[n],"lexicon-two",r),e[t+1].tag(a[n],"lexicon-two",r),1):t+2<e.length&&(n+=" "+e[t+2].reduced,void 0!==a[n]&&!0===a.hasOwnProperty(n))?(e[t].tag(a[n],"lexicon-three",r),e[t+1].tag(a[n],"lexicon-three",r),e[t+2].tag(a[n],"lexicon-three",r),2):t+3<e.length&&(n+=" "+e[t+3].reduced,void 0!==a[n]&&!0===a.hasOwnProperty(n))?(e[t].tag(a[n],"lexicon-four",r),e[t+1].tag(a[n],"lexicon-four",r),e[t+2].tag(a[n],"lexicon-four",r),e[t+3].tag(a[n],"lexicon-four",r),3):0};var Va=function(e,t){let r=t.words,a=t.hasCompound;for(let n=0;n<e.length;n+=1){let i=e[n].clean;if(!0===a[i]&&n+1<e.length){let r=Ta(e,n,t);if(r>0){n+=r;continue}}if(void 0===r[i]||!0!==r.hasOwnProperty(i))if(i===e[n].reduced||!0!==r.hasOwnProperty(e[n].reduced)){if(!0===Oa.test(i)){let a=i.replace(/^(under|over)-?/,"");!0===r.hasOwnProperty(a)&&e[n].tag(r[a],"noprefix-lexicon",t)}}else e[n].tag(r[e[n].reduced],"lexicon",t);else e[n].tag(r[i],"lexicon",t)}return e};const Ma=/[\'‘’‛‵′`´]$/,Ja=/^(m|k|cm|km|m)\/(s|h|hr)$/;const La=[[/^[\w\.]+@[\w\.]+\.[a-z]{2,3}$/,"Email"],[/^#[a-z0-9_\u00C0-\u00FF]{2,}$/,"HashTag"],[/^@1?[0-9](am|pm)$/i,"Time"],[/^@1?[0-9]:[0-9]{2}(am|pm)?$/i,"Time"],[/^@\w{2,}$/,"AtMention"],[/^(https?:\/\/|www\.)+\w+\.[a-z]{2,3}/,"Url"],[/^[a-z0-9./].+\.(com|net|gov|org|ly|edu|info|biz|dev|ru|jp|de|in|uk|br|io|ai)/,"Url"],[/^'[0-9]{2}$/,"Year"],[/^[012]?[0-9](:[0-5][0-9])(:[0-5][0-9])$/,"Time"],[/^[012]?[0-9](:[0-5][0-9])?(:[0-5][0-9])? ?(am|pm)$/i,"Time"],[/^[012]?[0-9](:[0-5][0-9])(:[0-5][0-9])? ?(am|pm)?$/i,"Time"],[/^[PMCE]ST$/,"Time"],[/^utc ?[+-]?[0-9]+?$/,"Time"],[/^[a-z0-9]*? o\'?clock$/,"Time"],[/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}/i,"Date"],[/^[0-9]{1,4}-[0-9]{1,2}-[0-9]{1,4}$/,"Date"],[/^[0-9]{1,4}\/[0-9]{1,2}\/[0-9]{1,4}$/,"Date"],[/^[0-9]{1,4}-[a-z]{2,9}-[0-9]{1,4}$/i,"Date"],[/^gmt[+-][0-9][0-9]?$/i,"Timezone"],[/^utc[+-][0-9][0-9]?$/i,"Timezone"],[/^ma?c\'.*/,"LastName"],[/^o\'[drlkn].*/,"LastName"],[/^ma?cd[aeiou]/,"LastName"],[/^(lol)+[sz]$/,"Expression"],[/^woo+a*?h?$/,"Expression"],[/^(un|de|re)\\-[a-z\u00C0-\u00FF]{2}/,"Verb"],[/^[0-9]{1,4}\.[0-9]{1,2}\.[0-9]{1,4}$/,"Date"],[/^[0-9]{3}-[0-9]{4}$/,"PhoneNumber"],[/^(\+?[0-9][ -])?[0-9]{3}[ -]?[0-9]{3}-[0-9]{4}$/,"PhoneNumber"],[/^[-+]?[\$\xA2-\xA5\u058F\u060B\u09F2\u09F3\u09FB\u0AF1\u0BF9\u0E3F\u17DB\u20A0-\u20BD\uA838\uFDFC\uFE69\uFF04\uFFE0\uFFE1\uFFE5\uFFE6][-+]?[0-9]+(,[0-9]{3})*(\.[0-9]+)?(k|m|b|bn)?\+?$/,["Money","Value"]],[/^[-+]?[0-9]+(,[0-9]{3})*(\.[0-9]+)?[\$\xA2-\xA5\u058F\u060B\u09F2\u09F3\u09FB\u0AF1\u0BF9\u0E3F\u17DB\u20A0-\u20BD\uA838\uFDFC\uFE69\uFF04\uFFE0\uFFE1\uFFE5\uFFE6]\+?$/,["Money","Value"]],[/^[-+]?[\$£]?[0-9]([0-9,.])+?(usd|eur|jpy|gbp|cad|aud|chf|cny|hkd|nzd|kr|rub)$/i,["Money","Value"]],[/^[-+]?[0-9]+(,[0-9]{3})*(\.[0-9]+)?\+?$/,["Cardinal","NumericValue"]],[/^[-+]?[0-9]+(,[0-9]{3})*(\.[0-9]+)?(st|nd|rd|r?th)$/,["Ordinal","NumericValue"]],[/^\.[0-9]+\+?$/,["Cardinal","NumericValue"]],[/^[-+]?[0-9]+(,[0-9]{3})*(\.[0-9]+)?%\+?$/,["Percent","Cardinal","NumericValue"]],[/^\.[0-9]+%$/,["Percent","Cardinal","NumericValue"]],[/^[0-9]{1,4}\/[0-9]{1,4}(st|nd|rd|th)?s?$/,["Fraction","NumericValue"]],[/^[0-9.]{1,3}[a-z]{0,2}[-–—][0-9]{1,3}[a-z]{0,2}$/,["Value","NumberRange"]],[/^[0-9][0-9]?(:[0-9][0-9])?(am|pm)? ?[-–—] ?[0-9][0-9]?(:[0-9][0-9])?(am|pm)?$/,["Time","NumberRange"]],[/^[0-9.]+([a-z]{1,4})$/,"Value"]],Sa=/^[IVXLCDM]{2,}$/,_a=/^M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;const Ka="Adjective",qa="Infinitive",Wa="PresentTense",Ra="Singular",Ua="PastTense",Qa="Expression";const Za="Adjective",Xa="Infinitive",Ya="PresentTense",en="Singular",tn="PastTense",rn="Adverb",an="Plural",nn="Verb",on="LastName";const sn={a:[[/.[aeiou]na$/,"Noun"],[/.[oau][wvl]ska$/,"LastName"],[/.[^aeiou]ica$/,Ra],[/^([hyj]a)+$/,Qa]],c:[[/.[^aeiou]ic$/,Ka]],d:[[/[aeiou](pp|ll|ss|ff|gg|tt|rr|bb|nn|mm)ed$/,Ua],[/.[aeo]{2}[bdgmnprvz]ed$/,Ua],[/.[aeiou][sg]hed$/,Ua],[/.[aeiou]red$/,Ua],[/.[aeiou]r?ried$/,Ua],[/.[bcdgtr]led$/,Ua],[/.[aoui]f?led$/,Ua],[/.[iao]sed$/,Ua],[/[aeiou]n?[cs]ed$/,Ua],[/[aeiou][rl]?[mnf]ed$/,Ua],[/[aeiou][ns]?c?ked$/,Ua],[/[aeiou][nl]?ged$/,Ua],[/.[tdbwxz]ed$/,Ua],[/[^aeiou][aeiou][tvx]ed$/,Ua],[/.[cdlmnprstv]ied$/,Ua],[/[^aeiou]ard$/,Ra],[/[aeiou][^aeiou]id$/,Ka],[/.[vrl]id$/,Ka]],e:[[/.[lnr]ize$/,qa],[/.[^aeiou]ise$/,qa],[/.[aeiou]te$/,qa],[/.[^aeiou][ai]ble$/,Ka],[/.[^aeiou]eable$/,Ka],[/.[ts]ive$/,Ka],[/[a-z]-like$/,Ka]],h:[[/.[^aeiouf]ish$/,Ka],[/.v[iy]ch$/,"LastName"],[/^ug?h+$/,Qa],[/^uh[ -]?oh$/,Qa],[/[a-z]-ish$/,Ka]],i:[[/.[oau][wvl]ski$/,"LastName"]],k:[[/^(k){2}$/,Qa]],l:[[/.[gl]ial$/,Ka],[/.[^aeiou]ful$/,Ka],[/.[nrtumcd]al$/,Ka],[/.[^aeiou][ei]al$/,Ka]],m:[[/.[^aeiou]ium$/,Ra],[/[^aeiou]ism$/,Ra],[/^h*u*m+$/,Qa],[/^\d+ ?[ap]m$/,"Date"]],n:[[/.[lsrnpb]ian$/,Ka],[/[^aeiou]ician$/,"Actor"],[/[aeiou][ktrp]in$/,"Gerund"]],o:[[/^no+$/,Qa],[/^(yo)+$/,Qa],[/^woo+[pt]?$/,Qa]],r:[[/.[bdfklmst]ler$/,"Noun"],[/[aeiou][pns]er$/,Ra],[/[^i]fer$/,qa],[/.[^aeiou][ao]pher$/,"Actor"],[/.[lk]er$/,"Noun"],[/.ier$/,"Comparative"]],t:[[/.[di]est$/,"Superlative"],[/.[icldtgrv]ent$/,Ka],[/[aeiou].*ist$/,Ka],[/^[a-z]et$/,"Verb"]],s:[[/.[^aeiou]ises$/,Wa],[/.[rln]ates$/,Wa],[/.[^z]ens$/,"Verb"],[/.[lstrn]us$/,Ra],[/.[aeiou]sks$/,Wa],[/.[aeiou]kes$/,Wa],[/[aeiou][^aeiou]is$/,Ra],[/[a-z]\'s$/,"Noun"],[/^yes+$/,Qa]],v:[[/.[^aeiou][ai][kln]ov$/,"LastName"]],y:[[/.[cts]hy$/,Ka],[/.[st]ty$/,Ka],[/.[gk]y$/,Ka],[/.[tnl]ary$/,Ka],[/.[oe]ry$/,Ra],[/[rdntkbhs]ly$/,"Adverb"],[/...lly$/,"Adverb"],[/[bszmp]{2}y$/,Ka],[/.(gg|bb|zz)ly$/,Ka],[/.[ai]my$/,Ka],[/[ea]{2}zy$/,Ka],[/.[^aeiou]ity$/,Ra]]},ln=[null,null,{ea:en,ia:"Noun",ic:Za,ly:rn,"'n":nn,"'t":nn},{oed:tn,ued:tn,xed:tn," so":rn,"'ll":"Modal","'re":"Copula",azy:Za,eer:"Noun",end:nn,ped:tn,ffy:Za,ify:Xa,ing:"Gerund",ize:Xa,lar:Za,mum:Za,nes:Ya,nny:Za,oid:Za,ous:Za,que:Za,rol:en,sis:en,zes:Ya},{amed:tn,aped:tn,ched:tn,lked:tn,nded:tn,cted:tn,dged:tn,akis:on,cede:Xa,chuk:on,czyk:on,ects:Ya,ends:nn,enko:on,ette:en,fies:Ya,fore:rn,gate:Xa,gone:Za,ices:an,ints:an,ines:an,ions:an,less:rn,llen:Za,made:Za,nsen:on,oses:Ya,ould:"Modal",some:Za,sson:on,tage:Xa,teen:"Value",tion:en,tive:Za,tors:"Noun",vice:en},{tized:tn,urned:tn,eased:tn,ances:an,bound:Za,ettes:an,fully:rn,ishes:Ya,ities:an,marek:on,nssen:on,ology:"Noun",ports:an,rough:Za,tches:Ya,tieth:"Ordinal",tures:an,wards:rn,where:rn},{auskas:on,keeper:"Actor",logist:"Actor",teenth:"Value"},{opoulos:on,borough:"Place",sdottir:on}];const un=/^(\u00a9|\u00ae|[\u2319-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/,cn={":(":!0,":)":!0,":P":!0,":p":!0,":O":!0,":3":!0,":|":!0,":/":!0,":\\":!0,":$":!0,":*":!0,":@":!0,":-(":!0,":-)":!0,":-P":!0,":-p":!0,":-O":!0,":-3":!0,":-|":!0,":-/":!0,":-\\":!0,":-$":!0,":-*":!0,":-@":!0,":^(":!0,":^)":!0,":^P":!0,":^p":!0,":^O":!0,":^3":!0,":^|":!0,":^/":!0,":^\\":!0,":^$":!0,":^*":!0,":^@":!0,"):":!0,"(:":!0,"$:":!0,"*:":!0,")-:":!0,"(-:":!0,"$-:":!0,"*-:":!0,")^:":!0,"(^:":!0,"$^:":!0,"*^:":!0,"<3":!0,"</3":!0,"<\\3":!0};const hn={lexicon:Va,punctuation:function(e,t,r){let a=e[t];if(Ma.test(a.text)&&!Ma.test(a.pre)&&!Ma.test(a.post)&&a.clean.length>2){let e=a.clean[a.clean.length-2];if("s"===e)return void a.tag(["Possessive","Noun"],"end-tick",r);"n"===e&&a.tag(["Gerund"],"chillin",r)}Ja.test(a.text)&&a.tag("Unit","per-sec",r)},regex:function(e,t){let r=e.text;for(let a=0;a<La.length;a+=1)if(!0===La[a][0].test(r)){e.tagSafe(La[a][1],"prefix #"+a,t);break}e.text.length>=2&&Sa.test(r)&&_a.test(r)&&e.tag("RomanNumeral","xvii",t)},suffix:function(e,t){!function(e,t){const r=e.clean.length;let a=7;r<=a&&(a=r-1);for(let n=a;n>1;n-=1){let a=e.clean.substr(r-n,r);if(!0===ln[a.length].hasOwnProperty(a)){let r=ln[a.length][a];e.tagSafe(r,"suffix -"+a,t);break}}}(e,t),function(e,t){let r=e.clean,a=r[r.length-1];if(!0===sn.hasOwnProperty(a)){let n=sn[a];for(let i=0;i<n.length;i+=1)if(!0===n[i][0].test(r)){e.tagSafe(n[i][1],`endReg ${a} #${i}`,t);break}}}(e,t)},emoji:(e,t)=>{let r=e.pre+e.text+e.post;var a;r=r.trim(),r=r.replace(/[.!?,]$/,""),!0===(e=>!(":"!==e.charAt(0)||null===e.match(/:.?$/)||e.match(" ")||e.length>35))(r)&&(e.tag("Emoji","comma-emoji",t),e.text=r,e.pre=e.pre.replace(":",""),e.post=e.post.replace(":","")),e.text.match(un)&&(e.tag("Emoji","unicode-emoji",t),e.text=r),!0===(a=(a=r).replace(/^[:;]/,":"),cn.hasOwnProperty(a))&&(e.tag("Emoticon","emoticon-emoji",t),e.text=r)}};var dn=function(e,t){let r=e.world;hn.lexicon(t,r);for(let e=0;e<t.length;e+=1){let a=t[e];hn.punctuation(t,e,r),hn.regex(a,r),hn.suffix(a,r),hn.emoji(a,r)}return e};const gn={beforeThisWord:{there:"Verb",me:"Verb",man:"Adjective",only:"Verb",him:"Verb",were:"Noun",took:"Noun",himself:"Verb",went:"Noun",who:"Noun",jr:"Person"},afterThisWord:{i:"Verb",first:"Noun",it:"Verb",there:"Verb",not:"Verb",because:"Noun",if:"Noun",but:"Noun",who:"Verb",this:"Noun",his:"Noun",when:"Noun",you:"Verb",very:"Adjective",old:"Noun",never:"Verb",before:"Noun"},beforeThisPos:{Copula:"Noun",PastTense:"Noun",Conjunction:"Noun",Modal:"Noun",Pluperfect:"Noun",PerfectTense:"Verb"},afterThisPos:{Adjective:"Noun",Possessive:"Noun",Determiner:"Noun",Adverb:"Verb",Pronoun:"Verb",Value:"Noun",Ordinal:"Noun",Modal:"Verb",Superlative:"Noun",Demonym:"Noun",Honorific:"Person"}},pn=Object.keys(gn.afterThisPos),mn=Object.keys(gn.beforeThisPos);var fn=function(e,t){for(let r=0;r<e.length;r+=1){let a=e[r];if(!0===a.isKnown())continue;let n=e[r-1];if(n){if(!0===gn.afterThisWord.hasOwnProperty(n.clean)){let e=gn.afterThisWord[n.clean];a.tag(e,"after-"+n.clean,t);continue}let e=pn.find(e=>n.tags[e]);if(void 0!==e){let r=gn.afterThisPos[e];a.tag(r,"after-"+e,t);continue}}let i=e[r+1];if(i){if(!0===gn.beforeThisWord.hasOwnProperty(i.clean)){let e=gn.beforeThisWord[i.clean];a.tag(e,"before-"+i.clean,t);continue}let e=mn.find(e=>i.tags[e]);if(void 0!==e){let r=gn.beforeThisPos[e];a.tag(r,"before-"+e,t);continue}}}};const bn=/^[A-Z][a-z'\u00C0-\u00FF]/,yn=/[0-9]/;var vn=function(e){let t=e.world;e.list.forEach(e=>{let r=e.terms();for(let e=1;e<r.length;e++){const a=r[e];!0===bn.test(a.text)&&!1===yn.test(a.text)&&void 0===a.tags.Date&&a.tag("ProperNoun","titlecase-noun",t)}})};const wn=/^(re|un)-?[a-z\u00C0-\u00FF]/,kn=/^(re|un)-?/;var An=function(e,t){let r=t.words;e.forEach(e=>{if(!0!==e.isKnown()&&!0===wn.test(e.clean)){let a=e.clean.replace(kn,"");a&&a.length>3&&void 0!==r[a]&&!0===r.hasOwnProperty(a)&&e.tag(r[a],"stem-"+a,t)}})};const Dn=["Uncountable","Pronoun","Place","Value","Person","Month","WeekDay","Holiday"],$n={isSingular:[/(ax|test)is$/i,/(octop|vir|radi|nucle|fung|cact|stimul)us$/i,/(octop|vir)i$/i,/(rl)f$/i,/(alias|status)$/i,/(bu)s$/i,/(al|ad|at|er|et|ed|ad)o$/i,/(ti)um$/i,/(ti)a$/i,/sis$/i,/(?:(^f)fe|(lr)f)$/i,/hive$/i,/s[aeiou]+ns$/i,/(^aeiouy|qu)y$/i,/(x|ch|ss|sh|z)$/i,/(matr|vert|ind|cort)(ix|ex)$/i,/(m|l)ouse$/i,/(m|l)ice$/i,/(antenn|formul|nebul|vertebr|vit)a$/i,/.sis$/i,/^(?!talis|.*hu)(.*)man$/i],isPlural:[/(^v)ies$/i,/ises$/i,/ives$/i,/(antenn|formul|nebul|vertebr|vit)ae$/i,/(octop|vir|radi|nucle|fung|cact|stimul)i$/i,/(buffal|tomat|tornad)oes$/i,/(analy|ba|diagno|parenthe|progno|synop|the)ses$/i,/(vert|ind|cort)ices$/i,/(matr|append)ices$/i,/(x|ch|ss|sh|s|z|o)es$/i,/is$/i,/men$/i,/news$/i,/.tia$/i,/(^f)ves$/i,/(lr)ves$/i,/(^aeiouy|qu)ies$/i,/(m|l)ice$/i,/(cris|ax|test)es$/i,/(alias|status)es$/i,/ics$/i]},Pn=[/ss$/,/sis$/,/[^aeiou][uo]s$/,/'s$/],En=[/i$/,/ae$/];var Hn=function(e,t){if(e.tags.Noun&&!e.tags.Acronym){let r=e.clean;if(e.tags.Singular||e.tags.Plural)return;if(r.length<=3)return void e.tag("Singular","short-singular",t);if(Dn.find(t=>e.tags[t]))return;if($n.isPlural.find(e=>e.test(r)))return void e.tag("Plural","plural-rules",t);if($n.isSingular.find(e=>e.test(r)))return void e.tag("Singular","singular-rules",t);if(!0===/s$/.test(r)){if(Pn.find(e=>e.test(r)))return;return void e.tag("Plural","plural-fallback",t)}if(En.find(e=>e.test(r)))return;e.tag("Singular","singular-fallback",t)}};let jn=["academy","administration","agence","agences","agencies","agency","airlines","airways","army","assoc","associates","association","assurance","authority","autorite","aviation","bank","banque","board","boys","brands","brewery","brotherhood","brothers","building society","bureau","cafe","caisse","capital","care","cathedral","center","central bank","centre","chemicals","choir","chronicle","church","circus","clinic","clinique","club","co","coalition","coffee","collective","college","commission","committee","communications","community","company","comprehensive","computers","confederation","conference","conseil","consulting","containers","corporation","corps","corp","council","crew","daily news","data","departement","department","department store","departments","design","development","directorate","division","drilling","education","eglise","electric","electricity","energy","ensemble","enterprise","enterprises","entertainment","estate","etat","evening news","faculty","federation","financial","fm","foundation","fund","gas","gazette","girls","government","group","guild","health authority","herald","holdings","hospital","hotel","hotels","inc","industries","institut","institute","institute of technology","institutes","insurance","international","interstate","investment","investments","investors","journal","laboratory","labs","liberation army","limited","local authority","local health authority","machines","magazine","management","marine","marketing","markets","media","memorial","mercantile exchange","ministere","ministry","military","mobile","motor","motors","musee","museum","news","news service","observatory","office","oil","optical","orchestra","organization","partners","partnership","people's party","petrol","petroleum","pharmacare","pharmaceutical","pharmaceuticals","pizza","plc","police","polytechnic","post","power","press","productions","quartet","radio","regional authority","regional health authority","reserve","resources","restaurant","restaurants","savings","school","securities","service","services","social club","societe","society","sons","standard","state police","state university","stock exchange","subcommittee","syndicat","systems","telecommunications","telegraph","television","times","tribunal","tv","union","university","utilities","workers"].reduce((function(e,t){return e[t]="Noun",e}),{});const Nn=function(e){return!!e.tags.Noun&&(!(e.tags.Pronoun||e.tags.Comma||e.tags.Possessive)&&!!(e.tags.Organization||e.tags.Acronym||e.tags.Place||e.titleCase()))};const xn=/^[A-Z]('s|,)?$/,Fn=/([A-Z]\.){2}[A-Z]?/i,Cn={I:!0,A:!0};const Bn={neighbours:fn,case:vn,stem:An,plural:Hn,organizations:function(e,t){for(let r=0;r<e.length;r+=1){let a=e[r];if(void 0!==jn[a.clean]&&!0===jn.hasOwnProperty(a.clean)){let n=e[r-1];if(void 0!==n&&!0===Nn(n)){n.tagSafe("Organization","org-word-1",t),a.tagSafe("Organization","org-word-2",t);continue}let i=e[r+1];if(void 0!==i&&"of"===i.clean&&e[r+2]&&Nn(e[r+2])){a.tagSafe("Organization","org-of-word-1",t),i.tagSafe("Organization","org-of-word-2",t),e[r+2].tagSafe("Organization","org-of-word-3",t);continue}}}},acronyms:function(e,t){e.forEach(e=>{!0!==e.tags.RomanNumeral&&(!0===Fn.test(e.text)&&e.tag("Acronym","period-acronym",t),e.isUpperCase()&&function(e,t){let r=e.reduced;return!!e.tags.Acronym||!t.words[r]&&!(r.length>5)&&e.isAcronym()}(e,t)?(e.tag("Acronym","acronym-step",t),e.tag("Noun","acronym-infer",t)):!Cn.hasOwnProperty(e.text)&&xn.test(e.text)&&(e.tag("Acronym","one-letter-acronym",t),e.tag("Noun","one-letter-infer",t)),e.tags.Organization&&e.text.length<=3&&e.tag("Acronym","acronym-org",t),e.tags.Organization&&e.isUpperCase()&&e.text.length<=6&&e.tag("Acronym","acronym-org-case",t))})}};var Gn=function(e,t){let r=e.world;return Bn.neighbours(t,r),Bn.case(e),Bn.stem(t,r),t.forEach(t=>{!1===t.isKnown()&&t.tag("Noun","noun-fallback",e.world)}),Bn.organizations(t,r),Bn.acronyms(t,r),t.forEach(t=>{Bn.plural(t,e.world)}),e};const zn=/n't$/,In={"won't":["will","not"],wont:["will","not"],"can't":["can","not"],cant:["can","not"],cannot:["can","not"],"shan't":["should","not"],dont:["do","not"],dun:["do","not"]};const On=/([a-z\u00C0-\u00FF]+)[\u0027\u0060\u00B4\u2018\u2019\u201A\u201B\u2032\u2035\u2039\u203A]([a-z]{1,2})$/i,Tn={ll:"will",ve:"have",re:"are",m:"am","n't":"not"};const Vn={wanna:["want","to"],gonna:["going","to"],im:["i","am"],alot:["a","lot"],ive:["i","have"],imma:["I","will"],"where'd":["where","did"],whered:["where","did"],"when'd":["when","did"],whend:["when","did"],howd:["how","did"],whatd:["what","did"],dunno:["do","not","know"],brb:["be","right","back"],gtg:["got","to","go"],irl:["in","real","life"],tbh:["to","be","honest"],imo:["in","my","opinion"],til:["today","i","learned"],rn:["right","now"],twas:["it","was"],"@":["at"]};const Mn=/([a-z\u00C0-\u00FF]+)[\u0027\u0060\u00B4\u2018\u2019\u201A\u201B\u2032\u2035\u2039\u203A]s$/i,Jn={that:!0,there:!0},Ln={here:!0,there:!0,everywhere:!0};const Sn=/[a-z\u00C0-\u00FF]'d$/,_n={how:!0,what:!0};const Kn=/^([0-9.]{1,3}[a-z]{0,2}) ?[-–—] ?([0-9]{1,3}[a-z]{0,2})$/i,qn=/^([0-9][0-9]?(:[0-9][0-9])?(am|pm)?) ?[-–—] ?([0-9][0-9]?(:[0-9][0-9])?(am|pm)?)$/i;const Wn=/^(l|c|d|j|m|n|qu|s|t)[\u0027\u0060\u00B4\u2018\u2019\u201A\u201B\u2032\u2035\u2039\u203A]([a-z\u00C0-\u00FF]+)$/i,Rn={l:"le",c:"ce",d:"de",j:"je",m:"me",n:"ne",qu:"que",s:"se",t:"tu"};const Un=Va,Qn=xt,Zn=function(e,t){if(!0===In.hasOwnProperty(e.clean))return In[e.clean];if("ain't"===e.clean||"aint"===e.clean)return function(e,t){let r=t.terms(),a=r.indexOf(e),n=r.slice(0,a).find(e=>e.tags.Noun);return n&&n.tags.Plural?["are","not"]:["is","not"]}(e,t);if(!0===zn.test(e.clean)){return[e.clean.replace(zn,""),"not"]}return null},Xn=function(e){let t=e.text.match(On);return null===t?null:Tn.hasOwnProperty(t[2])?[t[1],Tn[t[2]]]:null},Yn=function(e){return Vn.hasOwnProperty(e.clean)?Vn[e.clean]:null},ei=function(e,t,r){let a=e.text.match(Mn);if(null!==a){if(!0===((e,t)=>{if(e.tags.Possessive)return!0;if(e.tags.Pronoun||e.tags.QuestionWord)return!1;if(Jn.hasOwnProperty(e.reduced))return!1;let r=t.get(e.next);if(!r)return!0;if(r.tags.Verb)return!!r.tags.Infinitive||!!r.tags.PresentTense;if(r.tags.Noun)return!0!==Ln.hasOwnProperty(r.reduced);let a=t.get(r.next);return!(!a||!a.tags.Noun||a.tags.Pronoun)||(r.tags.Adjective||r.tags.Adverb||r.tags.Verb,!1)})(e,t.pool))return e.tag("#Possessive","isPossessive",r),null;if(null!==a)return((e,t)=>{let r=t.terms(),a=r.indexOf(e);return r.slice(a+1,a+3).find(e=>e.tags.PastTense)})(e,t)?[a[1],"has"]:[a[1],"is"]}return null},ti=function(e,t){if(Sn.test(e.clean)){let r=e.clean.replace(/'d$/,""),a=t.terms(),n=a.indexOf(e),i=a.slice(n+1,n+4);for(let e=0;e<i.length;e++){let t=i[e];if(t.tags.Verb)return t.tags.PastTense?[r,"had"]:!0===_n[r]?[r,"did"]:[r,"would"]}return[r,"would"]}return null},ri=function(e){if(!0===e.tags.PhoneNumber)return null;let t=e.text.match(Kn);return null!==t?[t[1],"to",t[2]]:(t=e.text.match(qn),null!==t?[t[1],"to",t[4]]:null)},ai=function(e){let t=e.text.match(Wn);if(null===t||!1===Rn.hasOwnProperty(t[1]))return null;let r=[Rn[t[1]],t[2]];return r[0]&&r[1]?r:null},ni=/^[0-9]+$/,ii=/^[0-9]+(st|nd|rd|th)$/,oi=/^[0-9:]+(am|pm)?$/,si=function(e,t){let r=Qn(e.join(" "),t.world,t.pool())[0],a=r.terms();Un(a,t.world);let n=a[0];return ii.test(n.text)?(a[0].tag("Ordinal","ord-range",t.world),a[2].tag("Ordinal","ord-range",t.world)):ni.test(n.text)?(a[0].tag("Cardinal","num-range",t.world),a[2].tag("Cardinal","num-range",t.world)):oi.test(n.text)&&(a[0].tag("Time","time-range",t.world),a[1].tag("Date","time-range",t.world),a[2].tag("Time","time-range",t.world)),a.forEach(e=>{e.implicit=e.text,e.text="",e.clean="",e.pre="",e.post="",0===Object.keys(e.tags).length&&(e.tags.Noun=!0)}),r};var li=function(e){let t=e.world;return e.list.forEach(r=>{let a=r.terms();for(let n=0;n<a.length;n+=1){let i=a[n],o=Zn(i,r);if(o=o||Xn(i),o=o||Yn(i),o=o||ei(i,r,t),o=o||ti(i,r),o=o||ri(i),o=o||ai(i),null!==o){let t=si(o,e);!0===r.has("#NumberRange")&&e.buildFrom([t]).tag("NumberRange"),t.terms(0).text=i.text,r.buildFrom(i.id,1,e.pool()).replace(t,e,!0)}}}),e};const ui=function(e,t){let r=e._cache.tags[t]||[];return r=r.map(t=>e.list[t]),e.buildFrom(r)};var ci=function(e){let t=ui(e,"Infinitive");return t.found&&(t=t.ifNo("@hasQuestionMark"),t=t.ifNo("(i|we|they)"),t.not("will be").match("[#Infinitive] (#Determiner|#Possessive) #Noun").notIf("(our|their)").match("#Infinitive").tag("Imperative","shut-the"),t.match("^[#Infinitive] #Adverb?$",0).tag("Imperative","go-fast"),t.match("[(do && #Infinitive)] not? #Verb",0).tag("Imperative","do-not"),t.match("[#Infinitive] (it|some) (#Comparative|#Preposition|please|now|again)",0).tag("Imperative","do-it")),t=function(e,t){let r=e._cache.words[t]||[];return r=r.map(t=>e.list[t]),e.buildFrom(r)}(e,"like"),t.match("#Adverb like").notIf("(really|generally|typically|usually|sometimes|often|just) [like]").tag("Adverb","adverb-like"),t=ui(e,"Adjective"),t.match("#Determiner #Adjective$").notIf("(#Comparative|#Superlative)").terms(1).tag("Noun","the-adj-1"),t=ui(e,"FirstName"),t.match("#FirstName (#Noun|@titleCase)").ifNo("^#Possessive").ifNo("(#Pronoun|#Plural)").ifNo("@hasComma .").lastTerm().tag("#LastName","firstname-noun"),t=ui(e,"Value"),t=t.match("#Value #PresentTense").ifNo("#Copula"),t.found&&(!0===t.has("(one|1)")?t.terms(1).tag("Singular","one-presentTense"):t.terms(1).tag("Plural","value-presentTense")),e.match("^(well|so|okay)").tag("Expression","well-"),e.match("#Value [of a second]",0).unTag("Value","of-a-second"),e.match("#Value [seconds]",0).unTag("Value","30-seconds").tag(["Unit","Plural"]),t=ui(e,"Gerund"),t.match("(be|been) (#Adverb|not)+? #Gerund").not("#Verb$").tag("Auxiliary","be-walking"),e.match("(try|use|attempt|build|make) #Verb").ifNo("(@hasComma|#Negative|#PhrasalVerb|#Copula|will|be)").lastTerm().tag("#Noun","do-verb"),t=ui(e,"Possessive"),t=t.match("#Possessive [#Infinitive]",0),t.lookBehind("(let|made|make|force|ask)").found||t.tag("Noun","her-match"),e};var hi=function(e){let t={};for(let r=0;r<e.length;r++)t[e[r]]=!0;return Object.keys(t)};var di=[{match:"too much",tag:"Adverb Adjective",reason:"bit-4"},{match:"u r",tag:"Pronoun Copula",reason:"u r"},{match:"#Copula (pretty|dead|full|well|sure) (#Adjective|#Noun)",tag:"#Copula #Adverb #Adjective",reason:"sometimes-adverb"},{match:"(#Pronoun|#Person) (had|#Adverb)? [better] #PresentTense",group:0,tag:"Modal",reason:"i-better"},{match:"[#Gerund] #Adverb? not? #Copula",group:0,tag:"Activity",reason:"gerund-copula"},{match:"[#Gerund] #Modal",group:0,tag:"Activity",reason:"gerund-modal"},{match:"holy (shit|fuck|hell)",tag:"Expression",reason:"swears-expression"},{match:"#Noun #Actor",tag:"Actor",reason:"thing-doer"},{match:"#Conjunction [u]",group:0,tag:"Pronoun",reason:"u-pronoun-2"},{match:"[u] #Verb",group:0,tag:"Pronoun",reason:"u-pronoun-1"},{match:"#Noun [(who|whom)]",group:0,tag:"Determiner",reason:"captain-who"},{match:"a bit much",tag:"Determiner Adverb Adjective",reason:"bit-3"},{match:"#Verb #Adverb? #Noun [(that|which)]",group:0,tag:"Preposition",reason:"that-prep"},{match:"@hasComma [which] (#Pronoun|#Verb)",group:0,tag:"Preposition",reason:"which-copula"},{match:"#Copula just [like]",group:0,tag:"Preposition",reason:"like-preposition"},{match:"#Noun [like] #Noun",group:0,tag:"Preposition",reason:"noun-like"},{match:"[had] #Noun+ #PastTense",group:0,tag:"Condition",reason:"had-he"},{match:"[were] #Noun+ to #Infinitive",group:0,tag:"Condition",reason:"were-he"},{match:"^how",tag:"QuestionWord",reason:"how-question"},{match:"[how] (#Determiner|#Copula|#Modal|#PastTense)",group:0,tag:"QuestionWord",reason:"how-is"},{match:"^which",tag:"QuestionWord",reason:"which-question"},{match:"[so] #Noun",group:0,tag:"Conjunction",reason:"so-conj"},{match:"[(who|what|where|why|how|when)] #Noun #Copula #Adverb? (#Verb|#Adjective)",group:0,tag:"Conjunction",reason:"how-he-is-x"}],gi={adverbAdjective:["dark","bright","flat","light","soft","pale","dead","dim","faux","little","wee","sheer","most","near","good","extra","all"],personDate:["april","june","may","jan","august","eve"],personMonth:["january","april","may","june","jan","sep"],personAdjective:["misty","rusty","dusty","rich","randy","young"],personVerb:["pat","wade","ollie","will","rob","buck","bob","mark","jack"],personPlace:["darwin","hamilton","paris","alexandria","houston","kobe","santiago","salvador","sydney","victoria"],personNoun:["art","baker","berg","bill","brown","charity","chin","christian","cliff","daisy","dawn","dick","dolly","faith","franco","gene","green","hall","hill","holly","hope","jean","jewel","joy","kelvin","king","kitty","lane","lily","melody","mercedes","miles","olive","penny","ray","reed","robin","rod","rose","sky","summer","trinity","van","viola","violet","wang","white"]};const pi=`(${gi.personDate.join("|")})`;var mi=[{match:"#Holiday (day|eve)",tag:"Holiday",reason:"holiday-day"},{match:"[sun] the #Ordinal",tag:"WeekDay",reason:"sun-the-5th"},{match:"[sun] #Date",group:0,tag:"WeekDay",reason:"sun-feb"},{match:"#Date (on|this|next|last|during)? [sun]",group:0,tag:"WeekDay",reason:"1pm-sun"},{match:"(in|by|before|during|on|until|after|of|within|all) [sat]",group:0,tag:"WeekDay",reason:"sat"},{match:"(in|by|before|during|on|until|after|of|within|all) [wed]",group:0,tag:"WeekDay",reason:"wed"},{match:"(in|by|before|during|on|until|after|of|within|all) [march]",group:0,tag:"Month",reason:"march"},{match:"[sat] #Date",group:0,tag:"WeekDay",reason:"sat-feb"},{match:"#Preposition [(march|may)]",group:0,tag:"Month",reason:"in-month"},{match:"this [(march|may)]",group:0,tag:"Month",reason:"this-month"},{match:"next [(march|may)]",group:0,tag:"Month",reason:"this-month"},{match:"last [(march|may)]",group:0,tag:"Month",reason:"this-month"},{match:"[(march|may)] the? #Value",group:0,tag:"Month",reason:"march-5th"},{match:"#Value of? [(march|may)]",group:0,tag:"Month",reason:"5th-of-march"},{match:"[(march|may)] .? #Date",group:0,tag:"Month",reason:"march-and-feb"},{match:"#Date .? [(march|may)]",group:0,tag:"Month",reason:"feb-and-march"},{match:"#Adverb [(march|may)]",group:0,tag:"Verb",reason:"quickly-march"},{match:"[(march|may)] #Adverb",group:0,tag:"Verb",reason:"march-quickly"},{match:"#Value of #Month",tag:"Date",reason:"value-of-month"},{match:"#Cardinal #Month",tag:"Date",reason:"cardinal-month"},{match:"#Month #Value to #Value",tag:"Date",reason:"value-to-value"},{match:"#Month the #Value",tag:"Date",reason:"month-the-value"},{match:"(#WeekDay|#Month) #Value",tag:"Date",reason:"date-value"},{match:"#Value (#WeekDay|#Month)",tag:"Date",reason:"value-date"},{match:"(#TextValue && #Date) #TextValue",tag:"Date",reason:"textvalue-date"},{match:`in [${pi}]`,group:0,tag:"Date",reason:"in-june"},{match:`during [${pi}]`,group:0,tag:"Date",reason:"in-june"},{match:`on [${pi}]`,group:0,tag:"Date",reason:"in-june"},{match:`by [${pi}]`,group:0,tag:"Date",reason:"by-june"},{match:`after [${pi}]`,group:0,tag:"Date",reason:"after-june"},{match:`#Date [${pi}]`,group:0,tag:"Date",reason:"in-june"},{match:pi+" #Value",tag:"Date",reason:"june-5th"},{match:pi+" #Date",tag:"Date",reason:"june-5th"},{match:pi+" #ProperNoun",tag:"Person",reason:"june-smith",safe:!0},{match:pi+" #Acronym? (#ProperNoun && !#Month)",tag:"Person",reason:"june-smith-jr"},{match:"#Cardinal [second]",tag:"Unit",reason:"one-second"},{match:"#Month #NumberRange",tag:"Date",reason:"aug 20-21"},{match:"(#Place|#Demonmym|#Time) (standard|daylight|central|mountain)? time",tag:"Timezone",reason:"std-time"},{match:"(eastern|mountain|pacific|central|atlantic) (standard|daylight|summer)? time",tag:"Timezone",reason:"eastern-time"},{match:"#Time [(eastern|mountain|pacific|central|est|pst|gmt)]",group:0,tag:"Timezone",reason:"5pm-central"},{match:"(central|western|eastern) european time",tag:"Timezone",reason:"cet"}];const fi=`(${gi.personAdjective.join("|")})`;var bi=[{match:"[all] #Determiner? #Noun",group:0,tag:"Adjective",reason:"all-noun"},{match:`#Adverb [${fi}]`,group:0,tag:"Adjective",reason:"really-rich"},{match:fi+" #Person",tag:"Person",reason:"randy-smith"},{match:fi+" #Acronym? #ProperNoun",tag:"Person",reason:"rusty-smith"},{match:"#Copula [(just|alone)]$",group:0,tag:"Adjective",reason:"not-adverb"},{match:"#Singular is #Adverb? [#PastTense$]",group:0,tag:"Adjective",reason:"is-filled"},{match:"[#PastTense] #Singular is",group:0,tag:"Adjective",reason:"smoked-poutine"},{match:"[#PastTense] #Plural are",group:0,tag:"Adjective",reason:"baked-onions"},{match:"well [#PastTense]",group:0,tag:"Adjective",reason:"well-made"},{match:"#Copula [fucked up?]",tag:"Adjective",reason:"swears-adjective"},{match:"#Singular (seems|appears) #Adverb? [#PastTense$]",group:0,tag:"Adjective",reason:"seems-filled"},{match:"(a|an) [#Gerund]",group:0,tag:"Adjective",reason:"a|an"},{match:"as [#Gerund] as",group:0,tag:"Adjective",reason:"as-gerund-as"},{match:"more [#Gerund] than",group:0,tag:"Adjective",reason:"more-gerund-than"},{match:"(so|very|extremely) [#Gerund]",group:0,tag:"Adjective",reason:"so-gerund"},{match:"(it|he|she|everything|something) #Adverb? was #Adverb? [#Gerund]",group:0,tag:"Adjective",reason:"it-was-gerund"},{match:"(found|found) it #Adverb? [#Gerund]",group:0,tag:"Adjective",reason:"found-it-gerund"},{match:"a (little|bit|wee) bit? [#Gerund]",group:0,tag:"Adjective",reason:"a-bit-gerund"},{match:"#Copula #Adjective? [(out|in|through)]$",group:0,tag:"Adjective",reason:"still-out"},{match:"^[#Adjective] (the|your) #Noun",group:0,tag:"Infinitive",reason:"shut-the"},{match:"the [said] #Noun",group:0,tag:"Adjective",reason:"the-said-card"},{match:"#Noun (that|which|whose) [#PastTense && !#Copula] #Noun",group:0,tag:"Adjective",reason:"that-past-noun"}],yi=[{match:"there (are|were) #Adjective? [#PresentTense]",group:0,tag:"Plural",reason:"there-are"},{match:"#Determiner [sun]",group:0,tag:"Singular",reason:"the-sun"},{match:"#Verb (a|an) [#Value]",group:0,tag:"Singular",reason:"did-a-value"},{match:"the [(can|will|may)]",group:0,tag:"Singular",reason:"the can"},{match:"#FirstName #Acronym? (#Possessive && #LastName)",tag:"Possessive",reason:"name-poss"},{match:"#Organization+ #Possessive",tag:"Possessive",reason:"org-possessive"},{match:"#Place+ #Possessive",tag:"Possessive",reason:"place-possessive"},{match:"(#Verb && !#Modal) (all|every|each|most|some|no) [#PresentTense]",group:0,tag:"Noun",reason:"all-presentTense"},{match:"#Determiner [#Adjective] #Copula",group:0,tag:"Noun",reason:"the-adj-is"},{match:"#Adjective [#Adjective] #Copula",group:0,tag:"Noun",reason:"adj-adj-is"},{match:"(had|have|#PastTense) #Adjective [#PresentTense]",group:0,tag:"Noun",reason:"adj-presentTense"},{match:"^#Adjective [#PresentTense]",group:0,tag:"Noun",reason:"start adj-presentTense"},{match:"#Value #Adjective [#PresentTense]",group:0,tag:"Noun",reason:"one-big-reason"},{match:"#PastTense #Adjective+ [#PresentTense]",group:0,tag:"Noun",reason:"won-wide-support"},{match:"(many|few|several|couple) [#PresentTense]",group:0,tag:"Noun",reason:"many-poses"},{match:"#Adverb #Adjective [#PresentTense]",group:0,tag:"Noun",reason:"very-big-dream"},{match:"#Adjective [#Infinitive] #Noun",group:0,tag:"Noun",reason:"good-wait-staff"},{match:"#Adjective #Adjective [#PresentTense]",group:0,tag:"Noun",reason:"adorable-little-store"},{match:"#Preposition #Adjective [#PresentTense]",group:0,tag:"Noun",reason:"of-basic-training"},{match:"#Adjective [#Gerund]",group:0,tag:"Noun",reason:"early-warning"},{match:"#Gerund #Adverb? #Comparative [#PresentTense]",group:0,tag:"Noun",reason:"higher-costs"},{match:"#Infinitive (this|that|the) [#Infinitive]",group:0,tag:"Noun",reason:"do-this-dance"},{match:"(his|her|its) [#Adjective]",group:0,tag:"Noun",reason:"his-fine"},{match:"some [#Verb] #Plural",group:0,tag:"Noun",reason:"determiner6"},{match:"more #Noun",tag:"Noun",reason:"more-noun"},{match:"(#Noun && @hasComma) #Noun (and|or) [#PresentTense]",group:0,tag:"Noun",reason:"noun-list"},{match:"(right|rights) of .",tag:"Noun",reason:"right-of"},{match:"a [bit]",group:0,tag:"Noun",reason:"bit-2"},{match:"#Possessive #Ordinal [#PastTense]",group:0,tag:"Noun",reason:"first-thought"},{match:"#Gerund #Determiner [#Infinitive]",group:0,tag:"Noun",reason:"running-a-show"},{match:"#Determiner #Adverb [#Infinitive]",group:0,tag:"Noun",reason:"the-reason"},{match:"(the|this|those|these) #Adjective [#Verb]",group:0,tag:"Noun",reason:"the-adj-verb"},{match:"(the|this|those|these) #Adverb #Adjective [#Verb]",group:0,tag:"Noun",reason:"determiner4"},{match:"#Determiner [#Adjective] (#Copula|#PastTense|#Auxiliary)",group:0,tag:"Noun",reason:"the-adj-2"},{match:"(the|this|a|an) [#Infinitive] #Adverb? #Verb",group:0,tag:"Noun",reason:"determiner5"},{match:"#Determiner [#Infinitive] #Noun",group:0,tag:"Noun",reason:"determiner7"},{match:"#Determiner #Adjective #Adjective? [#Infinitive]",group:0,tag:"Noun",reason:"a-nice-inf"},{match:"the [#Verb] #Preposition .",group:0,tag:"Noun",reason:"determiner1"},{match:"#Determiner [#Verb] of",group:0,tag:"Noun",reason:"the-verb-of"},{match:"#Adjective #Noun+ [#Infinitive] #Copula",group:0,tag:"Noun",reason:"career-move"},{match:"#Determiner #Noun of [#Verb]",group:0,tag:"Noun",reason:"noun-of-noun"},{match:"#Determiner [(western|eastern|northern|southern|central)] #Noun",group:0,tag:"Noun",reason:"western-line"},{match:"#Possessive [#Gerund]",group:0,tag:"Noun",reason:"her-polling"},{match:"(his|her|its) [#PresentTense]",group:0,tag:"Noun",reason:"its-polling"},{match:"(#Determiner|#Value) [(linear|binary|mobile|lexical|technical|computer|scientific|formal)] #Noun",group:0,tag:"Noun",reason:"technical-noun"},{match:"(the|those|these|a|an) [#Participle] #Noun",group:0,tag:"Adjective",reason:"blown-motor"},{match:"(the|those|these|a|an) #Adjective? [#Infinitive]",group:0,tag:"Noun",reason:"det-inf"},{match:"(the|those|these|a|an) #Adjective? [#PresentTense]",group:0,tag:"Noun",reason:"det-pres"},{match:"(the|those|these|a|an) #Adjective? [#PastTense]",group:0,tag:"Noun",reason:"det-past"},{match:"(this|that) [#Gerund]",group:0,tag:"Noun",reason:"this-gerund"},{match:"at some [#Infinitive]",group:0,tag:"Noun",reason:"at-some-inf"},{match:"(#Noun && @hasHyphen) #Verb",tag:"Noun",reason:"hyphen-verb"},{match:"is no [#Verb]",group:0,tag:"Noun",reason:"is-no-verb"},{match:"[#Verb] than",group:0,tag:"Noun",reason:"correction"},{match:"(go|goes|went) to [#Infinitive]",group:0,tag:"Noun",reason:"goes-to-verb"},{match:"(a|an) #Noun [#Infinitive] (#Preposition|#Noun)",group:0,tag:"Noun",reason:"a-noun-inf"},{match:"(a|an) #Noun [#Infinitive]$",group:0,tag:"Noun",reason:"a-noun-inf2"},{match:"do [so]",group:0,tag:"Noun",reason:"so-noun"},{match:"#Copula [#Infinitive] #Noun",group:0,tag:"Noun",reason:"is-pres-noun"},{match:"#Determiner #Adverb? [close]",group:0,tag:"Adjective",reason:"a-close"},{match:"#Determiner [(shit|damn|hell)]",group:0,tag:"Noun",reason:"swears-noun"},{match:"(the|these) [#Singular] (were|are)",group:0,tag:"Plural",reason:"singular-were"},{match:"#Gerund #Adjective? for [#Infinitive]",group:0,tag:"Noun",reason:"running-for"},{match:"#Gerund #Adjective to [#Infinitive]",group:0,tag:"Noun",reason:"running-to"},{match:"(many|any|some|several) [#PresentTense] for",group:0,tag:"Noun",reason:"any-verbs-for"},{match:"(have|had) [#Adjective] #Preposition .",group:0,tag:"Noun",reason:"have-fun"},{match:"co #Noun",tag:"Actor",reason:"co-noun"},{match:"to #PresentTense #Noun [#PresentTense] #Preposition",group:0,tag:"Noun",reason:"gas-exchange"},{match:"a #Noun+ or #Adverb+? [#Verb]",group:0,tag:"Noun",reason:"noun-or-noun"},{match:"[#Gerund] system",group:0,tag:"Noun",reason:"operating-system"},{match:"#PastTense (until|as|through|without) [#PresentTense]",group:0,tag:"Noun",reason:"waited-until-release"},{match:"#Gerund like #Adjective? [#PresentTense]",group:0,tag:"Plural",reason:"like-hot-cakes"},{match:"some #Adjective [#PresentTense]",group:0,tag:"Noun",reason:"some-reason"},{match:"for some [#PresentTense]",group:0,tag:"Noun",reason:"for-some-reason"},{match:"(same|some|the|that|a) kind of [#PresentTense]",group:0,tag:"Noun",reason:"some-kind-of"},{match:"(same|some|the|that|a) type of [#PresentTense]",group:0,tag:"Noun",reason:"some-type-of"},{match:"#Gerund #Adjective #Preposition [#PresentTense]",group:0,tag:"Noun",reason:"doing-better-for-x"},{match:"(get|got|have|had) #Comparative [#PresentTense]",group:0,tag:"Noun",reason:"got-better-aim"},{match:"#Pronoun #Infinitive [#Gerund] #PresentTense",group:0,tag:"Noun",reason:"tipping-sucks"}];var vi=[{match:"[still] #Adjective",group:0,tag:"Adverb",reason:"still-advb"},{match:"[still] #Verb",group:0,tag:"Adverb",reason:"still-verb"},{match:"[so] #Adjective",group:0,tag:"Adverb",reason:"so-adv"},{match:"[way] #Comparative",group:0,tag:"Adverb",reason:"way-adj"},{match:"[way] #Adverb #Adjective",group:0,tag:"Adverb",reason:"way-too-adj"},{match:"[all] #Verb",group:0,tag:"Adverb",reason:"all-verb"},{match:"(#Verb && !#Modal) [like]",group:0,tag:"Adverb",reason:"verb-like"},{match:"(barely|hardly) even",tag:"Adverb",reason:"barely-even"},{match:"[even] #Verb",group:0,tag:"Adverb",reason:"even-walk"},{match:"even left",tag:"#Adverb #Verb",reason:"even-left"},{match:"(#PresentTense && !#Copula) [(hard|quick|long|bright|slow|fast|backwards|forwards)]",group:0,tag:"Adverb",reason:"lazy-ly"},{match:"[much] #Adjective",group:0,tag:"Adverb",reason:"bit-1"},{match:"#Copula [#Adverb]$",group:0,tag:"Adjective",reason:"is-well"},{match:"a [(little|bit|wee) bit?] #Adjective",group:0,tag:"Adverb",reason:"a-bit-cold"},{match:`[${`(${gi.adverbAdjective.join("|")})`}] #Adjective`,group:0,tag:"Adverb",reason:"dark-green"},{match:"#Adverb [#Adverb]$",group:0,tag:"Adjective",reason:"kinda-sparkly"},{match:"#Adverb [#Adverb] (and|or|then)",group:0,tag:"Adjective",reason:"kinda-sparkly-and"},{match:"[super] #Adjective #Noun",group:0,tag:"Adverb",reason:"super-strong"}],wi=[{match:"1 #Value #PhoneNumber",tag:"PhoneNumber",reason:"1-800-Value"},{match:"#NumericValue #PhoneNumber",tag:"PhoneNumber",reason:"(800) PhoneNumber"},{match:"#Demonym #Currency",tag:"Currency",reason:"demonym-currency"},{match:"[second] #Noun",group:0,tag:"Ordinal",reason:"second-noun"},{match:"#Value+ [#Currency]",group:0,tag:"Unit",reason:"5-yan"},{match:"#Value [(foot|feet)]",group:0,tag:"Unit",reason:"foot-unit"},{match:"(minus|negative) #Value",tag:"Value",reason:"minus-value"},{match:"#Value [#Abbreviation]",group:0,tag:"Unit",reason:"value-abbr"},{match:"#Value [k]",group:0,tag:"Unit",reason:"value-k"},{match:"#Unit an hour",tag:"Unit",reason:"unit-an-hour"},{match:"#Value (point|decimal) #Value",tag:"Value",reason:"value-point-value"},{match:"(#Value|a) [(buck|bucks|grand)]",group:0,tag:"Currency",reason:"value-bucks"},{match:"#Determiner [(half|quarter)] #Ordinal",group:0,tag:"Value",reason:"half-ordinal"},{match:"a #Value",tag:"Value",reason:"a-value"},{match:"[#Value+] #Currency",group:0,tag:"Money",reason:"15 usd"},{match:"(hundred|thousand|million|billion|trillion|quadrillion)+ and #Value",tag:"Value",reason:"magnitude-and-value"},{match:"!once [(a|an)] (#Duration|hundred|thousand|million|billion|trillion)",group:0,tag:"Value",reason:"a-is-one"}];const ki=`(${gi.personVerb.join("|")})`;var Ai=[{match:"[#Adjective] #Possessive #Noun",group:0,tag:"Verb",reason:"gerund-his-noun"},{match:"[#Adjective] (us|you)",group:0,tag:"Gerund",reason:"loving-you"},{match:"(slowly|quickly) [#Adjective]",group:0,tag:"Gerund",reason:"slowly-adj"},{match:"(#Modal|i|they|we|do) not? [like]",group:0,tag:"PresentTense",reason:"modal-like"},{match:"do (simply|just|really|not)+ [(#Adjective|like)]",group:0,tag:"Verb",reason:"do-simply-like"},{match:"does (#Adverb|not)? [#Adjective]",group:0,tag:"PresentTense",reason:"does-mean"},{match:"i (#Adverb|do)? not? [mean]",group:0,tag:"PresentTense",reason:"i-mean"},{match:"#Noun #Adverb? [left]",group:0,tag:"PastTense",reason:"left-verb"},{match:"(this|that) [#Plural]",group:0,tag:"PresentTense",reason:"this-verbs"},{match:"[#Copula (#Adverb|not)+?] (#Gerund|#PastTense)",group:0,tag:"Auxiliary",reason:"copula-walking"},{match:"[(has|had) (#Adverb|not)+?] #PastTense",group:0,tag:"Auxiliary",reason:"had-walked"},{match:"#Adverb+? [(#Modal|did)+ (#Adverb|not)+?] #Verb",group:0,tag:"Auxiliary",reason:"modal-verb"},{match:"[#Modal (#Adverb|not)+? have (#Adverb|not)+? had (#Adverb|not)+?] #Verb",group:0,tag:"Auxiliary",reason:"would-have"},{match:"[(has|had) (#Adverb|not)+?] #PastTense",group:0,tag:"Auxiliary",reason:"had-walked"},{match:"[(do|does|will|have|had)] (not|#Adverb)+? #Verb",group:0,tag:"Auxiliary",reason:"have-had"},{match:"[about to] #Adverb? #Verb",group:0,tag:["Auxiliary","Verb"],reason:"about-to"},{match:"#Modal (#Adverb|not)+? be (#Adverb|not)+? #Verb",group:0,tag:"Auxiliary",reason:"would-be"},{match:"(were|was) being [#PresentTense]",group:0,tag:"PastTense",reason:"was-being"},{match:"[#Modal (#Adverb|not)+? have (#Adverb|not)+? had (#Adverb|not)+?] #Verb",group:0,tag:"Auxiliary",reason:"would-have"},{match:"(#Modal|had|has) (#Adverb|not)+? been (#Adverb|not)+? #Verb",group:0,tag:"Auxiliary",reason:"had-been"},{match:"[(be|being|been)] #Participle",group:0,tag:"Auxiliary",reason:"being-foo"},{match:"(#Verb && @hasHyphen) up",tag:"PhrasalVerb",reason:"foo-up"},{match:"(#Verb && @hasHyphen) off",tag:"PhrasalVerb",reason:"foo-off"},{match:"(#Verb && @hasHyphen) over",tag:"PhrasalVerb",reason:"foo-over"},{match:"(#Verb && @hasHyphen) out",tag:"PhrasalVerb",reason:"foo-out"},{match:"#PhrasalVerb [#PhrasalVerb]",group:0,tag:"Particle",reason:"phrasal-particle"},{match:"(lived|went|crept|go) [on] for",group:0,tag:"PhrasalVerb",reason:"went-on"},{match:"#Verb (him|her|it|us|himself|herself|itself|everything|something) [(up|down)]",group:0,tag:"Adverb",reason:"phrasal-pronoun-advb"},{match:"[will #Adverb? not? #Adverb? be] #Gerund",group:0,tag:"Copula",reason:"will-be-copula"},{match:"will #Adverb? not? #Adverb? [be] #Adjective",group:0,tag:"Copula",reason:"be-copula"},{match:"[march] (up|down|back|to|toward)",group:0,tag:"Infinitive",reason:"march-to"},{match:"#Modal [march]",group:0,tag:"Infinitive",reason:"must-march"},{match:"(let|make|made) (him|her|it|#Person|#Place|#Organization)+ [#Singular] (a|an|the|it)",group:0,tag:"Infinitive",reason:"let-him-glue"},{match:"will [#Adjective]",group:0,tag:"Verb",reason:"will-adj"},{match:"#Pronoun [#Adjective] #Determiner #Adjective? #Noun",group:0,tag:"Verb",reason:"he-adj-the"},{match:"#Copula [#Adjective] to #Verb",group:0,tag:"Verb",reason:"adj-to"},{match:"[open] #Determiner",group:0,tag:"Infinitive",reason:"open-the"},{match:"[#PresentTense] (are|were|was) #Adjective",group:0,tag:"Plural",reason:"compromises-are-possible"},{match:`#Modal [${ki}]`,group:0,tag:"Verb",reason:"would-mark"},{match:`#Adverb [${ki}]`,group:0,tag:"Verb",reason:"really-mark"},{match:"(to|#Modal) [mark]",group:0,tag:"PresentTense",reason:"to-mark"},{match:"^[#Infinitive] (is|was)",group:0,tag:"Noun",reason:"checkmate-is"},{match:ki+" #Person",tag:"Person",reason:"rob-smith"},{match:ki+" #Acronym #ProperNoun",tag:"Person",reason:"rob-a-smith"},{match:"[shit] (#Determiner|#Possessive|them)",group:0,tag:"Verb",reason:"swear1-verb"},{match:"[damn] (#Determiner|#Possessive|them)",group:0,tag:"Verb",reason:"swear2-verb"},{match:"[fuck] (#Determiner|#Possessive|them)",group:0,tag:"Verb",reason:"swear3-verb"},{match:"(become|fall|grow) #Adverb? [#PastTense]",group:0,tag:"Adjective",reason:"overly-weakened"},{match:"(a|an) #Adverb [#Participle] #Noun",group:0,tag:"Adjective",reason:"completely-beaten"},{match:"whose [#PresentTense] #Copula",group:0,tag:"Noun",reason:"whos-name-was"},{match:"#PhrasalVerb #PhrasalVerb #Preposition [#PresentTense]",group:0,tag:"Noun",reason:"given-up-on-x"}];var Di=[{match:"(west|north|south|east|western|northern|southern|eastern)+ #Place",tag:"Region",reason:"west-norfolk"},{match:"#City [(al|ak|az|ar|ca|ct|dc|fl|ga|id|il|nv|nh|nj|ny|oh|pa|sc|tn|tx|ut|vt|pr)]",group:0,tag:"Region",reason:"us-state"},{match:"portland [or]",group:0,tag:"Region",reason:"portland-or"},{match:"#ProperNoun+ (district|region|province|county|prefecture|municipality|territory|burough|reservation)",tag:"Region",reason:"foo-district"},{match:"(district|region|province|municipality|territory|burough|state) of #ProperNoun",tag:"Region",reason:"district-of-Foo"},{match:"in [#ProperNoun] #Place",group:0,tag:"Place",reason:"propernoun-place"},{match:"#Value #Noun (st|street|rd|road|crescent|cr|way|tr|terrace|avenue|ave)",tag:"Address",reason:"address-st"}];const $i=gi,Pi=`(${$i.personNoun.join("|")})`,Ei=`(${$i.personMonth.join("|")})`;var Hi=[{match:"[(1st|2nd|first|second)] #Honorific",group:0,tag:"Honorific",reason:"ordinal-honorific"},{match:"[(private|general|major|corporal|lord|lady|secretary|premier)] #Honorific? #Person",group:0,tag:"Honorific",reason:"ambg-honorifics"},{match:"#Copula [(#Noun|#PresentTense)] #LastName",group:0,tag:"FirstName",reason:"copula-noun-lastname"},{match:"(lady|queen|sister) #ProperNoun",tag:"FemaleName",reason:"lady-titlecase",safe:!0},{match:"(king|pope|father) #ProperNoun",tag:"MaleName",reason:"pope-titlecase",safe:!0},{match:"[(will|may|april|june|said|rob|wade|ray|rusty|drew|miles|jack|chuck|randy|jan|pat|cliff|bill)] #LastName",group:0,tag:"FirstName",reason:"maybe-lastname"},{match:"#FirstName [#Determiner #Noun] #LastName",group:0,tag:"NickName",reason:"first-noun-last"},{match:"#Possessive [#FirstName]",group:0,tag:"Person",reason:"possessive-name"},{match:"#ProperNoun (b|c|d|e|f|g|h|j|k|l|m|n|o|p|q|r|s|t|u|v|w|x|y|z) #ProperNoun",tag:"Person",reason:"titlecase-acronym-titlecase",safe:!0},{match:"#Acronym #LastName",tag:"Person",reason:"acronym-latname",safe:!0},{match:"#Person (jr|sr|md)",tag:"Person",reason:"person-honorific"},{match:"#Person #Person the? #RomanNumeral",tag:"Person",reason:"roman-numeral"},{match:"#FirstName [/^[^aiurck]$/]",group:0,tag:["Acronym","Person"],reason:"john-e"},{match:"#Honorific #Person",tag:"Person",reason:"honorific-person"},{match:"#Honorific #Acronym",tag:"Person",reason:"Honorific-TitleCase"},{match:"#Noun van der? #Noun",tag:"Person",reason:"van der noun",safe:!0},{match:"(king|queen|prince|saint|lady) of #Noun",tag:"Person",reason:"king-of-noun",safe:!0},{match:"(prince|lady) #Place",tag:"Person",reason:"lady-place"},{match:"(king|queen|prince|saint) #ProperNoun",tag:"Person",reason:"saint-foo"},{match:"[#ProperNoun] #Person",group:0,tag:"Person",reason:"proper-person",safe:!0},{match:"al (#Person|#ProperNoun)",tag:"Person",reason:"al-borlen",safe:!0},{match:"#FirstName de #Noun",tag:"Person",reason:"bill-de-noun"},{match:"#FirstName (bin|al) #Noun",tag:"Person",reason:"bill-al-noun"},{match:"#FirstName #Acronym #ProperNoun",tag:"Person",reason:"bill-acronym-title"},{match:"#FirstName #FirstName #ProperNoun",tag:"Person",reason:"bill-firstname-title"},{match:"#Honorific #FirstName? #ProperNoun",tag:"Person",reason:"dr-john-Title"},{match:"#FirstName the #Adjective",tag:"Person",reason:"name-the-great"},{match:"#FirstName (green|white|brown|hall|young|king|hill|cook|gray|price)",tag:"Person",reason:"bill-green"},{match:Pi+" #Person",tag:"Person",reason:"ray-smith",safe:!0},{match:Pi+" #Acronym? #ProperNoun",tag:"Person",reason:"ray-a-smith",safe:!0},{match:`#Infinitive #Determiner? #Adjective? #Noun? (to|for) [${Ei}]`,group:0,tag:"Person",reason:"ambig-person"},{match:`#Infinitive [${Ei}]`,group:0,tag:"Person",reason:"infinitive-person"},{match:`[${Ei}] #Modal`,group:0,tag:"Person",reason:"ambig-modal"},{match:"[may] be",group:0,tag:"Verb",reason:"may-be"},{match:`#Modal [${Ei}]`,group:0,tag:"Person",reason:"modal-ambig"},{match:`#Copula [${Ei}]`,group:0,tag:"Person",reason:"is-may"},{match:`[${Ei}] #Copula`,group:0,tag:"Person",reason:"may-is"},{match:`that [${Ei}]`,group:0,tag:"Person",reason:"that-month"},{match:`with [${Ei}]`,group:0,tag:"Person",reason:"with-month"},{match:`for [${Ei}]`,group:0,tag:"Person",reason:"for-month"},{match:`this [${Ei}]`,group:0,tag:"Month",reason:"this-may"},{match:`next [${Ei}]`,group:0,tag:"Month",reason:"next-may"},{match:`last [${Ei}]`,group:0,tag:"Month",reason:"last-may"},{match:`#Date [${Ei}]`,group:0,tag:"Month",reason:"date-may"},{match:`[${Ei}] the? #Value`,group:0,tag:"Month",reason:"may-5th"},{match:`#Value of [${Ei}]`,group:0,tag:"Month",reason:"5th-of-may"},{match:"#ProperNoun (van|al|bin) #ProperNoun",tag:"Person",reason:"title-van-title",safe:!0},{match:"#ProperNoun (de|du) la? #ProperNoun",tag:"Person",reason:"title-de-title",safe:!0},{match:"#Singular #Acronym #LastName",tag:"#Person",reason:"title-acro-noun",safe:!0},{match:"#FirstName (#Noun && #ProperNoun) #ProperNoun?",tag:"Person",reason:"firstname-titlecase"},{match:"#FirstName #Acronym #Noun",tag:"Person",reason:"n-acro-noun",safe:!0},{match:"#FirstName [(de|di|du|van|von) #Person]",group:0,tag:"LastName",reason:"de-firstname"},{match:`[${`(${$i.personPlace.join("|")})`}] (#ProperNoun && !#Place)`,group:0,tag:"FirstName",reason:"place-firstname"}];const ji=_e,Ni=hi;let xi=[];xi=xi.concat(di),xi=xi.concat(mi),xi=xi.concat(bi),xi=xi.concat(yi),xi=xi.concat(vi),xi=xi.concat(wi),xi=xi.concat(Ai),xi=xi.concat(Di),xi=xi.concat([{match:"#Noun (&|n) #Noun",tag:"Organization",reason:"Noun-&-Noun"},{match:"#Organization of the? #ProperNoun",tag:"Organization",reason:"org-of-place",safe:!0},{match:"#Organization #Country",tag:"Organization",reason:"org-country"},{match:"#ProperNoun #Organization",tag:"Organization",reason:"titlecase-org"},{match:"#ProperNoun (ltd|co|inc|dept|assn|bros)",tag:"Organization",reason:"org-abbrv"},{match:"the [#Acronym]",group:0,tag:"Organization",reason:"the-acronym",safe:!0},{match:"(world|global|international|national|#Demonym) #Organization",tag:"Organization",reason:"global-org"},{match:"#Noun+ (public|private) school",tag:"School",reason:"noun-public-school"}]),xi=xi.concat(Hi);let Fi=[];xi.forEach(e=>{e.reg=ji(e.match);let t=function(e){let t=[];if(1===e.reg.filter(e=>void 0!==e.fastOr).length){let r=e.reg.findIndex(e=>void 0!==e.fastOr);Object.keys(e.reg[r].fastOr).forEach(a=>{let n=Object.assign({},e);n.reg=n.reg.slice(0),n.reg[r]=Object.assign({},n.reg[r]),n.reg[r].word=a,delete n.reg[r].operator,delete n.reg[r].fastOr,t.push(n)})}return t}(e);t.length>0?Fi=Fi.concat(t):Fi.push(e)}),Fi.forEach(e=>(e.required=function(e){let t=[],r=[];return e.forEach(e=>{!0!==e.optional&&!0!==e.negative&&(void 0!==e.tag&&t.push(e.tag),void 0!==e.word&&r.push(e.word))}),{tags:Ni(t),words:Ni(r)}}(e.reg),e));const Ci=Fi,Bi=hi;const Gi=ci,zi=function(e){Ci.forEach(t=>{let r=[];t.required.words.forEach(t=>{r.push(e._cache.words[t]||[])}),t.required.tags.forEach(t=>{r.push(e._cache.tags[t]||[])});let a=function(e){if(0===e.length)return[];let t={};e.forEach(e=>{e=Bi(e);for(let r=0;r<e.length;r++)t[e[r]]=t[e[r]]||0,t[e[r]]+=1});let r=Object.keys(t);return r=r.filter(r=>t[r]===e.length),r=r.map(e=>Number(e)),r}(r);if(0===a.length)return;let n=a.map(t=>e.list[t]),i=e.buildFrom(n).match(t.reg,t.group);i.found&&(!0===t.safe?i.tagSafe(t.tag,t.reason):i.tag(t.tag,t.reason))})};const Ii=dn,Oi=Gn,Ti=li,Vi=function(e){return zi(e),Gi(e),e};var Mi=function(e){let t=e.termList();return e=Ii(e,t),e=Oi(e,t),(e=Ti(e)).cache(),(e=Vi(e)).uncache(),e.world.taggers.forEach(t=>{t(e)}),e};var Ji=function(e){class t extends e{stripPeriods(){return this.termList().forEach(e=>{!0===e.tags.Abbreviation&&e.next&&(e.post=e.post.replace(/^\./,""));let t=e.text.replace(/\./,"");e.set(t)}),this}addPeriods(){return this.termList().forEach(e=>{e.post=e.post.replace(/^\./,""),e.post="."+e.post}),this}}return t.prototype.unwrap=t.prototype.stripPeriods,e.prototype.abbreviations=function(e){let r=this.match("#Abbreviation");return"number"==typeof e&&(r=r.get(e)),new t(r.list,this,this.world)},e};const Li=/\./;var Si=function(e){class t extends e{stripPeriods(){return this.termList().forEach(e=>{let t=e.text.replace(/\./g,"");e.set(t)}),this}addPeriods(){return this.termList().forEach(e=>{let t=e.text.replace(/\./g,"");t=t.split("").join("."),!1===Li.test(e.post)&&(t+="."),e.set(t)}),this}}return t.prototype.unwrap=t.prototype.stripPeriods,t.prototype.strip=t.prototype.stripPeriods,e.prototype.acronyms=function(e){let r=this.match("#Acronym");return"number"==typeof e&&(r=r.get(e)),new t(r.list,this,this.world)},e};var _i=function(e){return e.prototype.clauses=function(t){let r=this.if("@hasComma").notIf("@hasComma @hasComma").notIf("@hasComma . .? (and|or) .").notIf("(#City && @hasComma) #Country").notIf("(#WeekDay && @hasComma) #Date").notIf("(#Date && @hasComma) #Year").notIf("@hasComma (too|also)$").match("@hasComma"),a=this.splitAfter(r),n=a.quotations();a=a.splitOn(n);let i=a.parentheses();a=a.splitOn(i);let o=a.if("#Copula #Adjective #Conjunction (#Pronoun|#Determiner) #Verb").match("#Conjunction");a=a.splitBefore(o);let s=a.if("if .{2,9} then .").match("then");a=a.splitBefore(s),a=a.splitBefore("as well as ."),a=a.splitBefore("such as ."),a=a.splitBefore("in addition to ."),a=a.splitAfter("@hasSemicolon"),a=a.splitAfter("@hasDash");let l=a.filter(e=>e.wordCount()>5&&e.match("#Verb+").length>=2);if(l.found){let e=l.splitAfter("#Noun .* #Verb .* #Noun+");a=a.splitOn(e.eq(0))}return"number"==typeof t&&(a=a.get(t)),new e(a.list,this,this.world)},e};var Ki=function(e){class t extends e{constructor(e,t,r){super(e,t,r),this.contracted=null}expand(){return this.list.forEach(e=>{let t=e.terms(),r=t[0].isTitleCase();t.forEach((e,r)=>{e.set(e.implicit||e.text),e.implicit=void 0,r<t.length-1&&""===e.post&&(e.post+=" ")}),r&&t[0].toTitleCase()}),this}}return e.prototype.contractions=function(e){let r=this.match("@hasContraction+");return"number"==typeof e&&(r=r.get(e)),new t(r.list,this,this.world)},e.prototype.expanded=e.prototype.isExpanded,e.prototype.contracted=e.prototype.isContracted,e};var qi=function(e){const t=function(e){let t=e.splitAfter("@hasComma").splitOn("(and|or) not?").not("(and|or) not?"),r=e.match("[.] (and|or)",0);return{things:t,conjunction:e.match("(and|or) not?"),beforeLast:r,hasOxford:r.has("@hasComma")}};class r extends e{conjunctions(){return this.match("(and|or)")}parts(){return this.splitAfter("@hasComma").splitOn("(and|or) not?")}items(){return t(this).things}add(e){return this.forEach(r=>{let a=t(r).beforeLast;a.append(e),a.termList(0).addPunctuation(",")}),this}remove(e){return this.items().if(e).remove()}hasOxfordComma(){return this.filter(e=>t(e).hasOxford)}addOxfordComma(){let e=this.items(),t=e.eq(e.length-2);return t.found&&!1===t.has("@hasComma")&&t.post(", "),this}removeOxfordComma(){let e=this.items(),t=e.eq(e.length-2);return t.found&&!0===t.has("@hasComma")&&t.post(" "),this}}return r.prototype.things=r.prototype.items,e.prototype.lists=function(e){let t=this.if("@hasComma+ .? (and|or) not? ."),a=t.match("(#Noun|#Adjective|#Determiner|#Article)+ #Conjunction not? (#Article|#Determiner)? #Adjective? #Noun+").if("#Noun"),n=t.match("(#Adjective|#Adverb)+ #Conjunction not? #Adverb? #Adjective+"),i=t.match("(#Verb|#Adverb)+ #Conjunction not? #Adverb? #Verb+"),o=a.concat(n);return o=o.concat(i),o=o.if("@hasComma"),"number"==typeof e&&(o=t.get(e)),new r(o.list,this,this.world)},e};const Wi={hour:"an",heir:"an",heirloom:"an",honest:"an",honour:"an",honor:"an",uber:"an"},Ri={a:!0,e:!0,f:!0,h:!0,i:!0,l:!0,m:!0,n:!0,o:!0,r:!0,s:!0,x:!0},Ui=[/^onc?e/i,/^u[bcfhjkqrstn][aeiou]/i,/^eul/i];const Qi={isSingular:[/(ax|test)is$/i,/(octop|vir|radi|nucle|fung|cact|stimul)us$/i,/(octop|vir)i$/i,/(rl)f$/i,/(alias|status)$/i,/(bu)s$/i,/(al|ad|at|er|et|ed|ad)o$/i,/(ti)um$/i,/(ti)a$/i,/sis$/i,/(?:(^f)fe|(lr)f)$/i,/hive$/i,/(^aeiouy|qu)y$/i,/(x|ch|ss|sh|z)$/i,/(matr|vert|ind|cort)(ix|ex)$/i,/(m|l)ouse$/i,/(m|l)ice$/i,/(antenn|formul|nebul|vertebr|vit)a$/i,/.sis$/i,/^(?!talis|.*hu)(.*)man$/i],isPlural:[/(antenn|formul|nebul|vertebr|vit)ae$/i,/(octop|vir|radi|nucle|fung|cact|stimul)i$/i,/men$/i,/.tia$/i,/(m|l)ice$/i]},Zi=/s$/;const Xi={he:"his",she:"hers",they:"theirs",we:"ours",i:"mine",you:"yours",her:"hers",their:"theirs",our:"ours",my:"mine",your:"yours"};const Yi=function(e){return!0===e.has("#Plural")||!0!==e.has("(#Pronoun|#Place|#Value|#Person|#Uncountable|#Month|#WeekDay|#Holiday|#Possessive)")},eo=function(e){if(e.has("#Person")||e.has("#Place"))return"";if(e.has("#Plural"))return"the";let t=e.text("normal").trim();if(Wi.hasOwnProperty(t))return Wi[t];let r=t.substr(0,1);if(e.has("^@isAcronym")&&Ri.hasOwnProperty(r))return"an";for(let e=0;e<Ui.length;e++)if(Ui[e].test(t))return"a";return/^[aeiou]/i.test(t)?"an":"a"},to=function(e){return!Qi.isSingular.find(t=>t.test(e))&&(!0===Zi.test(e)||(!!Qi.isPlural.find(t=>t.test(e))||null))},ro=function(e){let t=e.text("text").trim();return Xi.hasOwnProperty(t)?(e.replaceWith(Xi[t],!0),void e.tag("Possessive","toPossessive")):/s$/.test(t)?(t+="'",e.replaceWith(t,!0),void e.tag("Possessive","toPossessive")):(t+="'s",e.replaceWith(t,!0),void e.tag("Possessive","toPossessive"))},ao=function(e){let t={main:e};if(e.has("#Noun (of|by|for) .")){let r=e.splitAfter("[#Noun+]",0);t.main=r.eq(0),t.post=r.eq(1)}return t};const no={json:function(e){let t=null;"number"==typeof e&&(t=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let r=[];return this.forEach(t=>{let a=t.json(e)[0];a.article=eo(t),r.push(a)}),null!==t?r[t]:r},adjectives:function(){let e=this.lookAhead("^(that|who|which)? (was|is|will)? be? #Adverb? #Adjective+");return e=e.concat(this.lookBehind("#Adjective+ #Adverb?$")),e=e.match("#Adjective"),e.sort("index")},isPlural:function(){return this.if("#Plural")},hasPlural:function(){return this.filter(e=>Yi(e))},toPlural:function(e){let t=this.world.transforms.toPlural;return this.forEach(r=>{if(r.has("#Plural")||!1===Yi(r))return;let a=ao(r).main,n=a.text("reduced");if((a.has("#Singular")||!0!==to(n))&&(n=t(n,this.world),a.replace(n).tag("#Plural"),e)){let e=a.lookBefore("(an|a) #Adjective?$").not("#Adjective");!0===e.found&&e.remove()}}),this},toSingular:function(e){let t=this.world.transforms.toSingular;return this.forEach(r=>{if(r.has("^#Singular+$")||!1===Yi(r))return;let a=ao(r).main,n=a.text("reduced");if((a.has("#Plural")||!0===to(n))&&(n=t(n,this.world),a.replace(n).tag("#Singular"),e)){let e=r,t=r.lookBefore("#Adjective");t.found&&(e=t);let a=eo(e);e.insertBefore(a)}}),this},toPossessive:function(){return this.forEach(e=>{ro(e)}),this}};var io=function(e){class t extends e{}return Object.assign(t.prototype,no),e.prototype.nouns=function(e,r={}){let a=this.match("(#City && @hasComma) (#Region|#Country)"),n=this.not(a).splitAfter("@hasComma");n=n.concat(a);let i=n.quotations();return i.found&&(n=n.splitOn(i.eq(0))),n=n.match("#Noun+ (of|by)? the? #Noun+?"),!0!==r.keep_anaphora&&(n=n.not("#Pronoun"),n=n.not("(there|these)"),n=n.not("(#Month|#WeekDay)"),n=n.not("(my|our|your|their|her|his)")),n=n.not("(of|for|by|the)$"),"number"==typeof e&&(n=n.get(e)),new t(n.list,this,this.world)},e};const oo=/\(/,so=/\)/;var lo=function(e){class t extends e{unwrap(){return this.list.forEach(e=>{let t=e.terms(0);t.pre=t.pre.replace(oo,"");let r=e.lastTerm();r.post=r.post.replace(so,"")}),this}}return e.prototype.parentheses=function(e){let r=[];return this.list.forEach(e=>{let t=e.terms();for(let a=0;a<t.length;a+=1){const n=t[a];if(oo.test(n.pre))for(let i=a;i<t.length;i+=1)if(so.test(t[i].post)){let t=i-a+1;r.push(e.buildFrom(n.id,t)),a=i;break}}}),"number"==typeof e?(r=r[e]?[r[e]]:[],new t(r,this,this.world)):new t(r,this,this.world)},e};var uo=function(e){class t extends e{constructor(e,t,r){super(e,t,r),this.contracted=null}strip(){return this.list.forEach(e=>{e.terms().forEach(e=>{let t=e.text.replace(/'s$/,"");e.set(t||e.text)})}),this}}return e.prototype.possessives=function(e){let r=this.match("#Noun+? #Possessive");return"number"==typeof e&&(r=r.get(e)),new t(r.list,this,this.world)},e};const co={'"':'"',"＂":"＂","'":"'","“":"”","‘":"’","‟":"”","‛":"’","„":"”","⹂":"”","‚":"’","«":"»","‹":"›","‵":"′","‶":"″","‷":"‴","〝":"〞","`":"´","〟":"〞"},ho=RegExp("("+Object.keys(co).join("|")+")");var go=function(e){class t extends e{unwrap(){return this}}return e.prototype.quotations=function(e){let r=[];return this.list.forEach(e=>{let t=e.terms();for(let a=0;a<t.length;a+=1){const n=t[a];if(ho.test(n.pre)){let i=(n.pre.match(ho)||[])[0],o=co[i];for(let i=a;i<t.length;i+=1)if(-1!==t[i].post.indexOf(o)){let t=i-a+1;r.push(e.buildFrom(n.id,t)),a=i;break}}}}),"number"==typeof e?(r=r[e]?[r[e]]:[],new t(r,this,this.world)):new t(r,this,this.world)},e.prototype.quotes=e.prototype.quotations,e};var po=function(e,t){let r=e.verb,a=r.text("reduced");if(r.has("#Infinitive"))return a;let n=null;return r.has("#PastTense")?n="PastTense":r.has("#Gerund")?n="Gerund":r.has("#PresentTense")?n="PresentTense":r.has("#Participle")?n="Participle":r.has("#Actor")&&(n="Actor"),t.transforms.toInfinitive(a,t,n)};var mo=function(e){let t=e.verb;if(t.has("(are|were|does)")||e.auxiliary.has("(are|were|does)"))return!0;let r=function(e){return e.lookBehind("#Noun+").last()}(t);return!r.has("(he|she|many|both)")&&(!!r.has("(we|they|you|i)")||!r.has("#Person")&&(!!r.has("#Plural")||!r.has("#Singular")&&(!t.has("(is|am|do|was)")&&(!(e.auxiliary.has("(is|am|do|was)")&&!e.negative.found)&&null))))};const fo=po,bo=mo;var yo=function(e){let t=e.lookBehind(),r=t.nouns(null,{keep_anaphora:!0}).last();return r.found||(r=t.match("(that|this|each)").last(),r=r.tag("#Noun").nouns()),r};const vo=yo;const wo=mo;const ko=po,Ao=e=>{let t=!1,r=wo(e),a=e.negative.found;e.verb.lookBehind("i (#Adverb|#Verb)?$").found&&(t=!0);let n={PastTense:"was",PresentTense:"is",FutureTense:"will be",Infinitive:"is",Gerund:"being",Actor:"",PerfectTense:"been",Pluperfect:"been"};return r&&(n.PastTense="were",n.PresentTense="are",n.Infinitive="are"),!0===t&&(n.PastTense="was",n.PresentTense="am",n.Infinitive="am"),a&&(n.PastTense+=" not",n.PresentTense+=" not",n.FutureTense="will not be",n.Infinitive+=" not",n.PerfectTense="not "+n.PerfectTense,n.Pluperfect="not "+n.Pluperfect,n.Gerund="not "+n.Gerund),n},Do=function(e){let t=e.verb.text();return{PastTense:t+" have",PresentTense:t,FutureTense:t,Infinitive:t}},$o=mo;var Po=function(e,t){let r=e.verb;if(r.has("#Copula")||"be"===r.out("normal")&&e.auxiliary.has("will"))return Ao(e);if(e.auxiliary.has("are")&&r.has("#Gerund")){let r=e.original.clone(),a=r.clone().replace("are","were"),n=r.clone().replace("are","will be"),i=ko(e,t);return{PastTense:a.text(),PresentTense:r.text(),FutureTense:n.text(),Infinitive:i}}if(r.has("#Modal"))return Do(e);let a=ko(e,t);if(!a)return{};let n=t.transforms.conjugate(a,t);n.Infinitive=a;let i=$o(e);!0===i&&(n.PresentTense=n.Infinitive);let o=e.verb.termList(0).hasHyphen();if(e.particle.found){let t=e.particle.text(),r=!0===o?"-":" ";Object.keys(n).forEach(e=>n[e]+=r+t)}const s=e.negative.found;return n.FutureTense=n.FutureTense||"will "+n.Infinitive,s&&(n.PastTense="did not "+n.Infinitive,n.FutureTense="will not "+n.Infinitive,i?(n.PresentTense="do not "+n.Infinitive,n.Infinitive="do not "+n.Infinitive):(n.PresentTense="does not "+n.Infinitive,n.Infinitive="does not "+n.Infinitive),n.Gerund="not "+n.Gerund),n};const Eo=Po;var Ho={useParticiple:function(e){return!!e.auxiliary.has("(could|should|would|may|can|must)")||(!!e.auxiliary.has("am .+? being")||!!e.auxiliary.has("had .+? been"))},toParticiple:function(e,t){if(e.auxiliary.has("(have|had)")&&e.verb.has("#Participle"))return;let r=Eo(e,t),a=r.Participle||r.PastTense;a&&e.verb.replaceWith(a,!1),e.auxiliary.has("am .+? being")&&(e.auxiliary.remove("am"),e.auxiliary.replace("being","have been")),e.auxiliary.has("have")||e.auxiliary.append("have"),e.verb.tag("Participle","toParticiple"),e.auxiliary.replace("can","could"),e.auxiliary.replace("be have","have been"),e.auxiliary.replace("not have","have not"),e.auxiliary.tag("Auxiliary")}};const jo=function(e,t){let r=e.verb;if(!e.negative.found){if(e.auxiliary.found)return e.auxiliary.eq(0).append("not"),void(e.auxiliary.has("#Modal have not")&&e.auxiliary.replace("have not","not have"));if(r.has("(#Copula|will|has|had|do)"))r.append("not");else{if(r.has("#PastTense")){let a=fo(e,t);return r.replaceWith(a,!0),void r.prepend("did not")}if(r.has("#PresentTense")){let a=fo(e,t);return r.replaceWith(a,!0),void(bo(e)?r.prepend("do not"):r.prepend("does not"))}if(r.has("#Gerund")){let a=fo(e,t);return r.replaceWith(a,!0),void r.prepend("not")}bo(e)?r.prepend("does not"):r.prepend("do not")}}},No=function(e){let t={adverb:e.match("#Adverb+"),negative:e.match("#Negative"),auxiliary:e.match("#Auxiliary+").not("(#Negative|#Adverb)"),particle:e.match("#Particle"),verb:e.match("#Verb+").not("(#Adverb|#Negative|#Auxiliary|#Particle)"),original:e,subject:vo(e)};if(t.verb.has("(#PresentTense|#PastTense|#Infinitive) #Gerund$")&&(t.verb=t.verb.not("#Gerund$")),!t.verb.found)return Object.keys(t).forEach(e=>{t[e]=t[e].not(".")}),t.verb=e,t;if(t.adverb&&t.adverb.found){let r=t.adverb.text("reduced")+"$";e.has(r)&&(t.adverbAfter=!0)}return t},xo=mo,Fo=yo,Co=Po,{toParticiple:Bo,useParticiple:Go}=Ho,zo=function(e){return e.auxiliary.remove("(will|are|am|being)"),e.auxiliary.remove("(did|does)"),e.auxiliary.remove("(had|has|have)"),e.particle.remove(),e.negative.remove(),e};const Io={json:function(e){let t=null;"number"==typeof e&&(t=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let r=[];return this.forEach(t=>{let a=t.json(e)[0],n=No(t);a.parts={},Object.keys(n).forEach(e=>{n[e]&&"Doc"===n[e].isA?a.parts[e]=n[e].text("normal"):a.parts[e]=n[e]}),a.isNegative=t.has("#Negative"),a.conjugations=Co(n,this.world),r.push(a)}),null!==t?r[t]:r},adverbs:function(){let e=[];this.forEach(t=>{let r=No(t).adverb;r.found&&(e=e.concat(r.list))});let t=this.lookBehind("#Adverb+$");return t.found&&(e=t.list.concat(e)),t=this.lookAhead("^#Adverb+"),t.found&&(e=e.concat(t.list)),this.buildFrom(e)},isPlural:function(){let e=[];return this.forEach(t=>{let r=No(t);!0===xo(r,this.world)&&e.push(t.list[0])}),this.buildFrom(e)},isSingular:function(){let e=[];return this.forEach(t=>{let r=No(t);!1===xo(r,this.world)&&e.push(t.list[0])}),this.buildFrom(e)},conjugate:function(){let e=[];return this.forEach(t=>{let r=No(t),a=Co(r,this.world);e.push(a)}),e},toPastTense:function(){return this.forEach(e=>{let t=No(e);if(Go(t))return void Bo(t,this.world);if(e.has("#Imperative"))return;if(e.has("be")&&e.lookBehind("to$").found)return;if(t.verb.has("#Gerund")&&t.auxiliary.has("(is|will|was)"))return void e.replace("is","was");let r=Co(t,this.world).PastTense;r&&(t=zo(t),t.verb.replaceWith(r,!1),t.auxiliary.remove("(do|did|will)"))}),this},toPresentTense:function(){return this.forEach(e=>{if(e.has("#Imperative"))return;let t=No(e),r=Co(t,this.world),a=r.PresentTense;if(e.lookBehind("(i|we) (#Adverb|#Verb)?$").found&&(a=r.Infinitive),a){if(t.auxiliary.has("(have|had) been"))return t.auxiliary.replace("(have|had) been","am being"),void(r.Particle&&(a=r.Particle||r.PastTense));t.verb.replaceWith(a,!1),t.verb.tag("PresentTense"),t=zo(t),t.auxiliary.remove("#Modal"),t.auxiliary.remove("(do|did|will)")}}),this},toFutureTense:function(){return this.forEach(e=>{let t=No(e);if(Go(t))return;if(e.has("#Imperative"))return;let r=Co(t,this.world).FutureTense;r&&(t=zo(t),t.auxiliary.remove("#Modal"),t.verb.replaceWith(r,!1),t.verb.tag("FutureTense"),t.auxiliary.remove("(do|did|will)"))}),this},toInfinitive:function(){return this.forEach(e=>{let t=No(e),r=Co(t,this.world).Infinitive;r&&(e.replaceWith(r,!1),e.tag("Infinitive"))}),this},toGerund:function(){return this.forEach(e=>{let t=No(e),r=Co(t,this.world).Gerund;r&&(e.replaceWith(r,!1),e.tag("Gerund"))}),this},toParticiple:function(){return this.forEach(e=>{let t=No(e),r=!t.auxiliary.found;Bo(t,this.world),r&&(t.verb.prepend(t.auxiliary.text()),t.auxiliary.remove())}),this},isNegative:function(){return this.if("#Negative")},isPositive:function(){return this.ifNo("#Negative")},isImperative:function(){return this.if("#Imperative")},toNegative:function(){return this.list.forEach(e=>{let t=this.buildFrom([e]),r=No(t);jo(r,t.world)}),this},toPositive:function(){let e=this.match("do not #Verb");return e.found&&e.remove("do not"),this.remove("#Negative")},subject:function(){let e=[];return this.forEach(t=>{let r=Fo(t);r.list[0]&&e.push(r.list[0])}),this.buildFrom(e)}};const Oo=Ia,To=[Ji,Si,_i,Ki,qi,io,lo,uo,go,function(e){class t extends e{}return Object.assign(t.prototype,Io),t.prototype.negate=t.prototype.toNegative,e.prototype.verbs=function(e){let r=this.match("(#Adverb|#Auxiliary|#Verb|#Negative|#Particle)+");r=r.not("^#Adverb+"),r=r.not("#Adverb+$");let a=r.match("(#Adverb && @hasComma) #Adverb"),n=r.not(a).splitAfter("@hasComma");return n=n.concat(a),n.sort("index"),n=n.if("#Verb"),n.has("(is|was)$")&&(n=n.splitBefore("(is|was)$")),n.has("#PresentTense #Adverb #PresentTense")&&(n=n.splitBefore("#Adverb #PresentTense")),"number"==typeof e&&(n=n.get(e)),new t(n.list,this,this.world)},e},function(e){class t extends e{}return e.prototype.people=function(e){let r=this.splitAfter("@hasComma");return r=r.match("#Person+"),"number"==typeof e&&(r=r.get(e)),new t(r.list,this,this.world)},e}];const Vo={misc:Ga,selections:Ia},Mo=Mi,Jo=xt,Lo=function(e){return Object.keys(Oo).forEach(t=>e.prototype[t]=Oo[t]),To.forEach(t=>t(e)),e};class So{constructor(e,t,r){this.list=e,Object.defineProperty(this,"from",{enumerable:!1,value:t,writable:!0}),void 0===r&&void 0!==t&&(r=t.world),Object.defineProperty(this,"world",{enumerable:!1,value:r,writable:!0}),Object.defineProperty(this,"_cache",{enumerable:!1,writable:!0,value:{}}),Object.defineProperty(this,"found",{get:()=>this.list.length>0}),Object.defineProperty(this,"length",{get:()=>this.list.length}),Object.defineProperty(this,"isA",{get:()=>"Doc"})}tagger(){return Mo(this)}pool(){return this.list.length>0?this.list[0].pool:this.all().list[0].pool}}So.prototype.buildFrom=function(e){return e=e.map(e=>e.clone(!0)),new So(e,this,this.world)},So.prototype.fromText=function(e){let t=Jo(e,this.world,this.pool());return this.buildFrom(t)},Object.assign(So.prototype,Vo.misc),Object.assign(So.prototype,Vo.selections),Lo(So);const _o={untag:"unTag",and:"match",notIf:"ifNo",only:"if",onlyIf:"if"};Object.keys(_o).forEach(e=>So.prototype[e]=So.prototype[_o[e]]);const Ko=Va;const qo=xt,Wo=zt,Ro=So,Uo=nt,Qo=ne,Zo=ot,Xo=function(e){let t=e.termList();return Ko(t,e.world),e.world.taggers.forEach(t=>{t(e)}),e},Yo=_e;var es=function e(t){let r=t;const a=function(e="",t){t&&r.addWords(t);let a=qo(e,r),n=new Ro(a,null,r);return n.tagger(),n};return a.tokenize=function(e="",t){let a=r;t&&(a=a.clone(),a.words={},a.addWords(t));let n=qo(e,a),i=new Ro(n,null,a);return(t||i.world.taggers.length>0)&&Xo(i),i},a.extend=function(e){return e(Ro,r,this,Uo,Qo,Zo),this},a.fromJSON=function(e){let t=Wo(e,r);return new Ro(t,null,r)},a.clone=function(){return e(r.clone())},a.verbose=function(e=!0){return r.verbose(e),this},a.world=function(){return r},a.parseMatch=function(e,t){return Yo(e,t)},a.version="13.11.3",a.import=a.load,a.plugin=a.extend,a}(new Rr);/* harmony default export */ const compromise = (es);

;// ./node_modules/compromise-numbers/builds/compromise-numbers.mjs
var compromise_numbers_e=function(e,n){let t=e.match("#Value+? #Money+ #Currency+ (and #Money+ #Currency+)+?");return e.match("#Money").forEach((e=>{e.lookAfter("#Currency").found||(t=t.concat(e))})),"number"==typeof n&&(t=t.get(n)),t};const compromise_numbers_n="twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|fourty";var compromise_numbers_t=function(e,t){let r=e.match("#Value+");if(r.has("#NumericValue #NumericValue")&&(r.has("#Value @hasComma #Value")?r.splitAfter("@hasComma"):r.has("#NumericValue #Fraction")?r.splitAfter("#NumericValue #Fraction"):r=r.splitAfter("#NumericValue")),r.has("#Value #Value #Value")&&!r.has("#Multiple")&&r.has("("+compromise_numbers_n+") #Cardinal #Cardinal")&&(r=r.splitAfter("("+compromise_numbers_n+") #Cardinal")),r.has("#Value #Value")){r.has("#NumericValue #NumericValue")&&(r=r.splitOn("#Year")),r.has("("+compromise_numbers_n+") (eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)")&&(r=r.splitAfter("("+compromise_numbers_n+")"));let e=r.match("#Cardinal #Cardinal");if(e.found&&!r.has("(point|decimal|#Fraction)")&&!e.has("#Cardinal (#Multiple|point|decimal)")){let t=r.has(`(one|two|three|four|five|six|seven|eight|nine) (${compromise_numbers_n})`),a=e.has("("+compromise_numbers_n+") #Cardinal"),i=e.has("#Multiple #Value");t||a||i||e.terms().forEach((e=>{r=r.splitOn(e)}))}r.match("#Ordinal #Ordinal").match("#TextValue").found&&!r.has("#Multiple")&&(r.has("("+compromise_numbers_n+") #Ordinal")||(r=r.splitAfter("#Ordinal"))),r.has("#Ordinal #Cardinal")&&(r=r.splitBefore("#Cardinal+")),r.has("#TextValue #NumericValue")&&!r.has("("+compromise_numbers_n+"|#Multiple)")&&(r=r.splitBefore("#NumericValue+"))}return r.has("#NumberRange")&&(r=r.splitAfter("#NumberRange")),"number"==typeof t&&(r=r.get(t)),r};var compromise_numbers_r=function(e,n){let t=e.match("#Fraction+");return t=t.filter((e=>!e.lookBehind("#Value and$").found)),"number"==typeof n&&(t=t.eq(n)),t};var compromise_numbers_a=function(e,n){let t=e.match("#Percent+");return t=t.concat(e.match("[#Cardinal] percent",0)),"number"==typeof n&&(t=t.eq(n)),t};var compromise_numbers_i={ones:{zeroth:0,first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9},teens:{tenth:10,eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15,sixteenth:16,seventeenth:17,eighteenth:18,nineteenth:19,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19},tens:{twentieth:20,thirtieth:30,fortieth:40,fourtieth:40,fiftieth:50,sixtieth:60,seventieth:70,eightieth:80,ninetieth:90,twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90},multiples:{hundredth:100,thousandth:1e3,millionth:1e6,billionth:1e9,trillionth:1e12,quadrillionth:1e15,quintillionth:1e18,sextillionth:1e21,septillionth:1e24,hundred:100,thousand:1e3,million:1e6,billion:1e9,trillion:1e12,quadrillion:1e15,quintillion:1e18,sextillion:1e21,septillion:1e24,grand:1e3}};const compromise_numbers_s=compromise_numbers_i;const compromise_numbers_o=compromise_numbers_i;const compromise_numbers_u=e=>{const n=[{reg:/^(minus|negative)[\s\-]/i,mult:-1},{reg:/^(a\s)?half[\s\-](of\s)?/i,mult:.5}];for(let t=0;t<n.length;t++)if(!0===n[t].reg.test(e))return{amount:n[t].mult,str:e.replace(n[t].reg,"")};return{amount:1,str:e}},compromise_numbers_l=compromise_numbers_i,compromise_numbers_m=(e,n)=>{if(compromise_numbers_s.ones.hasOwnProperty(e)){if(n.ones||n.teens)return!1}else if(compromise_numbers_s.teens.hasOwnProperty(e)){if(n.ones||n.teens||n.tens)return!1}else if(compromise_numbers_s.tens.hasOwnProperty(e)&&(n.ones||n.teens||n.tens))return!1;return!0},compromise_numbers_c=function(e){let n="0.";for(let t=0;t<e.length;t++){let r=e[t];if(!0===compromise_numbers_o.ones.hasOwnProperty(r))n+=compromise_numbers_o.ones[r];else if(!0===compromise_numbers_o.teens.hasOwnProperty(r))n+=compromise_numbers_o.teens[r];else if(!0===compromise_numbers_o.tens.hasOwnProperty(r))n+=compromise_numbers_o.tens[r];else{if(!0!==/^[0-9]$/.test(r))return 0;n+=r}}return parseFloat(n)},compromise_numbers_h=e=>e=(e=(e=(e=(e=(e=(e=(e=e.replace(/1st$/,"1")).replace(/2nd$/,"2")).replace(/3rd$/,"3")).replace(/([4567890])r?th$/,"$1")).replace(/^[$€¥£¢]/,"")).replace(/[%$€¥£¢]$/,"")).replace(/,/g,"")).replace(/([0-9])([a-z\u00C0-\u00FF]{1,2})$/,"$1"),compromise_numbers_f=/^([0-9,\. ]+)\/([0-9,\. ]+)$/,compromise_numbers_d={"a few":3,"a couple":2,"a dozen":12,"two dozen":24,zero:0},compromise_numbers_y=e=>Object.keys(e).reduce(((n,t)=>n+=e[t]),0);var compromise_numbers_p=function(e){if(!0===compromise_numbers_d.hasOwnProperty(e))return compromise_numbers_d[e];if("a"===e||"an"===e)return 1;const n=compromise_numbers_u(e);let t=null,r={},a=0,i=!1;const s=(e=n.str).split(/[ -]/);for(let e=0;e<s.length;e++){let o=s[e];if(o=compromise_numbers_h(o),!o||"and"===o)continue;if("-"===o||"negative"===o){i=!0;continue}if("-"===o.charAt(0)&&(i=!0,o=o.substr(1)),"point"===o)return a+=compromise_numbers_y(r),a+=compromise_numbers_c(s.slice(e+1,s.length)),a*=n.amount,a;const u=o.match(compromise_numbers_f);if(u){const e=parseFloat(u[1].replace(/[, ]/g,"")),n=parseFloat(u[2].replace(/[, ]/g,""));n&&(a+=e/n||0)}else{if(compromise_numbers_l.tens.hasOwnProperty(o)&&r.ones&&1===Object.keys(r).length&&(a=100*r.ones,r={}),!1===compromise_numbers_m(o,r))return null;if(/^[0-9\.]+$/.test(o))r.ones=parseFloat(o);else if(!0===compromise_numbers_l.ones.hasOwnProperty(o))r.ones=compromise_numbers_l.ones[o];else if(!0===compromise_numbers_l.teens.hasOwnProperty(o))r.teens=compromise_numbers_l.teens[o];else if(!0===compromise_numbers_l.tens.hasOwnProperty(o))r.tens=compromise_numbers_l.tens[o];else if(!0===compromise_numbers_l.multiples.hasOwnProperty(o)){let n=compromise_numbers_l.multiples[o];if(n===t)return null;if(100===n&&void 0!==s[e+1]){const t=s[e+1];compromise_numbers_l.multiples[t]&&(n*=compromise_numbers_l.multiples[t],e+=1)}null===t||n<t?(a+=(compromise_numbers_y(r)||1)*n,t=n,r={}):(a+=compromise_numbers_y(r),t=n,a=(a||1)*n,r={})}}}return a+=compromise_numbers_y(r),a*=n.amount,a*=i?-1:1,0===a&&0===Object.keys(r).length?null:a};const compromise_numbers_b=/s$/,compromise_numbers_g=compromise_numbers_p,compromise_numbers_x=function(e){let n=e.text("reduced");return compromise_numbers_g(n)};let compromise_numbers_$={half:2,halve:2,quarter:4};var compromise_numbers_v=function(e){let n=function(e){let n=e.text("reduced");return compromise_numbers_$.hasOwnProperty(n)?{numerator:1,denominator:compromise_numbers_$[n]}:null}(e=e.clone())||function(e){let n=e.text("reduced").match(/^([-+]?[0-9]+)\/([-+]?[0-9]+)(st|nd|rd|th)?s?$/);return n&&n[1]&&n[0]?{numerator:Number(n[1]),denominator:Number(n[2])}:null}(e)||function(e){let n=e.match("[<num>#Value+] out of every? [<den>#Value+]");if(!0!==n.found)return null;let{num:t,den:r}=n.groups();return t&&r?(t=compromise_numbers_x(t),r=compromise_numbers_x(r),"number"==typeof t&&"number"==typeof r?{numerator:t,denominator:r}:null):null}(e)||function(e){let n=e.match("[<num>(#Cardinal|a)+] [<dem>#Fraction+]");if(!0!==n.found)return null;let{num:t,dem:r}=n.groups();t=t.has("a")?1:compromise_numbers_x(t);let a=r.text("reduced");return compromise_numbers_b.test(a)&&(a=a.replace(compromise_numbers_b,""),r.replaceWith(a)),r=compromise_numbers_$.hasOwnProperty(a)?compromise_numbers_$[a]:compromise_numbers_x(r),"number"==typeof t&&"number"==typeof r?{numerator:t,denominator:r}:null}(e)||function(e){let n=e.match("^#Ordinal$");if(!0!==n.found)return null;if(e.lookAhead("^of ."))return{numerator:1,denominator:compromise_numbers_x(n)};return null}(e)||null;return null!==n&&n.numerator&&n.denominator&&(n.decimal=n.numerator/n.denominator,n.decimal=(e=>{let n=Math.round(1e3*e)/1e3;return 0===n&&0!==e?e:n})(n.decimal)),n};const compromise_numbers_w=compromise_numbers_p,compromise_numbers_k=compromise_numbers_v;var compromise_numbers_C=function(e){let n=e.text("reduced"),t=/[0-9],[0-9]/.test(e.text("text")),r=function(e,n,t){let r=(e=e.replace(/,/g,"")).split(/^([^0-9]*)([0-9.,]*)([^0-9]*)$/);if(r&&r[2]&&n.terms().length<2){let n=parseFloat(r[2]||e);"number"!=typeof n&&(n=null);let a=r[3]||"";return"st"!==a&&"nd"!==a&&"rd"!==a&&"th"!==a||(a=""),"m"!==a&&"M"!==a||(n*=1e6,a=""),"k"!==a&&"k"!==a||(n*=1e3,a=""),n=t?1/n:n,{prefix:r[1]||"",num:n,suffix:a}}return null}(n,e);if(null!==r)return r.hasComma=t,r;let a=e.match("#Fraction #Fraction+$");a=!1===a.found?e.match("^#Fraction$"):a;let i=null;a.found&&(i=compromise_numbers_k(a),n=(e=(e=e.not(a)).not("and$")).text("reduced"));let s=0;return n&&(s=compromise_numbers_w(n)||0),i&&i.decimal&&(s+=i.decimal),{hasComma:t,prefix:"",num:s,suffix:""}};var compromise_numbers_O=function(e){if(e<1e6)return String(e);let n;return n="number"==typeof e?e.toFixed(0):e,-1===n.indexOf("e+")?n:n.replace(".","").split("e+").reduce((function(e,n){return e+Array(n-e.length+2).join(0)}))};const compromise_numbers_V=compromise_numbers_O,compromise_numbers_F=[["ninety",90],["eighty",80],["seventy",70],["sixty",60],["fifty",50],["forty",40],["thirty",30],["twenty",20]],compromise_numbers_M=["","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"],compromise_numbers_E=[[1e24,"septillion"],[1e20,"hundred sextillion"],[1e21,"sextillion"],[1e20,"hundred quintillion"],[1e18,"quintillion"],[1e17,"hundred quadrillion"],[1e15,"quadrillion"],[1e14,"hundred trillion"],[1e12,"trillion"],[1e11,"hundred billion"],[1e9,"billion"],[1e8,"hundred million"],[1e6,"million"],[1e5,"hundred thousand"],[1e3,"thousand"],[100,"hundred"],[1,"one"]],compromise_numbers_N=function(e){let n=[];if(e>100)return n;for(let t=0;t<compromise_numbers_F.length;t++)e>=compromise_numbers_F[t][1]&&(e-=compromise_numbers_F[t][1],n.push(compromise_numbers_F[t][0]));return compromise_numbers_M[e]&&n.push(compromise_numbers_M[e]),n};var compromise_numbers_P=function(e){if(0===e||"0"===e)return"zero";e>1e21&&(e=compromise_numbers_V(e));let n=[];e<0&&(n.push("minus"),e=Math.abs(e));let t=function(e){let n=e,t=[];return compromise_numbers_E.forEach((r=>{if(e>=r[0]){let e=Math.floor(n/r[0]);n-=e*r[0],e&&t.push({unit:r[1],count:e})}})),t}(e);for(let e=0;e<t.length;e++){let r=t[e].unit;"one"===r&&(r="",n.length>1&&n.push("and")),n=n.concat(compromise_numbers_N(t[e].count)),n.push(r)}return n=n.concat((e=>{const n=["zero","one","two","three","four","five","six","seven","eight","nine"];let t=[],r=compromise_numbers_V(e).match(/\.([0-9]+)/);if(!r||!r[0])return t;t.push("point");let a=r[0].split("");for(let e=0;e<a.length;e++)t.push(n[a[e]]);return t})(e)),n=n.filter((e=>e)),0===n.length&&(n[0]=""),n.join(" ")};const compromise_numbers_z=compromise_numbers_O;const compromise_numbers_A=compromise_numbers_P,compromise_numbers_j={one:"first",two:"second",three:"third",five:"fifth",eight:"eighth",nine:"ninth",twelve:"twelfth",twenty:"twentieth",thirty:"thirtieth",forty:"fortieth",fourty:"fourtieth",fifty:"fiftieth",sixty:"sixtieth",seventy:"seventieth",eighty:"eightieth",ninety:"ninetieth"};var compromise_numbers_q=e=>{let n=compromise_numbers_A(e).split(" "),t=n[n.length-1];return compromise_numbers_j.hasOwnProperty(t)?n[n.length-1]=compromise_numbers_j[t]:n[n.length-1]=t.replace(/y$/,"i")+"th",n.join(" ")};var compromise_numbers_S={prefixes:{"¢":"cents",$:"dollars","£":"pounds","¥":"yen","€":"euros","₡":"colón","฿":"baht","₭":"kip","₩":"won","₹":"rupees","₽":"ruble","₺":"liras"},suffixes:{"%":"percent",s:"seconds",cm:"centimetres",km:"kilometres"}};const compromise_numbers_T=compromise_numbers_O,compromise_numbers_R=compromise_numbers_P,compromise_numbers_L=function(e){if(!e&&0!==e)return null;let n=e%100;if(n>10&&n<20)return String(e)+"th";const t={0:"th",1:"st",2:"nd",3:"rd"};let r=compromise_numbers_z(e),a=r.slice(r.length-1,r.length);return r+=t[a]?t[a]:"th",r},compromise_numbers_W=compromise_numbers_q,compromise_numbers_B=compromise_numbers_S.prefixes,compromise_numbers_D=compromise_numbers_S.suffixes,compromise_numbers_U={usd:!0,eur:!0,jpy:!0,gbp:!0,cad:!0,aud:!0,chf:!0,cny:!0,hkd:!0,nzd:!0,kr:!0,rub:!0},compromise_numbers_K=function(e){return compromise_numbers_B.hasOwnProperty(e.prefix)&&(e.suffix+=compromise_numbers_B[e.prefix],e.prefix=""),compromise_numbers_D.hasOwnProperty(e.suffix)&&(e.suffix=compromise_numbers_D[e.suffix]),compromise_numbers_U.hasOwnProperty(e.suffix)&&(e.suffix=e.suffix.toUpperCase()),e.suffix&&(e.suffix=" "+e.suffix),e};var compromise_numbers_Y=function(e,n,t){let r=String(e.num);return n?(e=compromise_numbers_K(e),t?(r=compromise_numbers_W(r),`${e.prefix||""}${r}${e.suffix||""}`):(r=compromise_numbers_R(r),`${e.prefix||""}${r}${e.suffix||""}`)):t?(r=compromise_numbers_L(r),`${(e=compromise_numbers_K(e)).prefix||""}${r}${e.suffix||""}`):(!0===e.hasComma&&(r=e.num.toLocaleString()),r=compromise_numbers_T(r),`${e.prefix||""}${r}${e.suffix||""}`)};const compromise_numbers_G=compromise_numbers_C,compromise_numbers_H=function(e,n,t){if(!1===e)return;let r=n.lookAhead("^(#Unit|#Noun)");r.has("(#Address|#Money|#Percent)")||n.has("#Ordinal")||(1===t.num?r.nouns().toSingular():r.has("#Singular")&&r.nouns().toPlural())},compromise_numbers_I=compromise_numbers_Y,compromise_numbers_Q=compromise_numbers_p;let compromise_numbers_Z={json:function(e){let n=null;"number"==typeof e&&(n=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let t=[];return this.forEach((n=>{let r=n.json(e)[0],a=compromise_numbers_G(n);r.prefix=a.prefix,r.number=a.num,r.suffix=a.suffix,r.cardinal=compromise_numbers_I(a,!1,!1),r.ordinal=compromise_numbers_I(a,!1,!0),r.textCardinal=compromise_numbers_I(a,!0,!1),r.textOrdinal=compromise_numbers_I(a,!0,!0),t.push(r)})),null!==n?t[n]:t},units:function(){let e=this.lookAhead("(#Unit|#Noun)+");return e=e.splitAfter("@hasComma").first(),e=e.not("#Pronoun"),e.first()},isOrdinal:function(){return this.if("#Ordinal")},isCardinal:function(){return this.if("#Cardinal")},toNumber:function(){return this.forEach((e=>{let n=compromise_numbers_G(e);if(null===n.num)return;let t=compromise_numbers_I(n,!1,e.has("#Ordinal"));e.replaceWith(t,!0),e.tag("NumericValue")})),this},toLocaleString:function(){return this.forEach((e=>{let n=compromise_numbers_G(e);if(null===n.num)return;n.num=n.num.toLocaleString();let t=compromise_numbers_I(n,!1,e.has("#Ordinal"));e.replaceWith(t,!0)})),this},toText:function(){return this.forEach((e=>{let n=compromise_numbers_G(e);if(null===n.num)return;let t=compromise_numbers_I(n,!0,e.has("#Ordinal"));e.replaceWith(t,!0),e.tag("TextValue")})),this},toCardinal:function(e){return this.if("#Ordinal").forEach((n=>{let t=compromise_numbers_G(n);if(null===t.num)return;let r=compromise_numbers_I(t,n.has("#TextValue"),!1);if(n.has("#NumberRange")){let e=n.termList()[0];e.text&&""===e.post&&(e.post=" ")}n.replaceWith(r,!0),n.tag("Cardinal"),compromise_numbers_H(e,n,t)})),this},toOrdinal:function(){return this.if("#Cardinal").forEach((e=>{let n=compromise_numbers_G(e);if(null===n.num)return;let t=compromise_numbers_I(n,e.has("#TextValue"),!0);if(e.has("#NumberRange")){let n=e.termList()[0];n.text&&""===n.post&&(n.post=" ")}e.replaceWith(t,!0),e.tag("Ordinal");let r=this.lookAhead("^#Plural");r.found&&r.nouns().toSingular()})),this},isEqual:function(e){return this.filter((n=>compromise_numbers_G(n).num===e))},greaterThan:function(e){return this.filter((n=>compromise_numbers_G(n).num>e))},lessThan:function(e){return this.filter((n=>compromise_numbers_G(n).num<e))},between:function(e,n){return this.filter((t=>{let r=compromise_numbers_G(t).num;return r>e&&r<n}))},set:function(e,n){return void 0===e||("string"==typeof e&&(e=compromise_numbers_Q(e)),this.forEach((t=>{let r=compromise_numbers_G(t);if(r.num=e,null===r.num)return;let a=compromise_numbers_I(r,t.has("#TextValue"),t.has("#Ordinal"));(t=t.not("#Currency")).replaceWith(a,!0),compromise_numbers_H(n,t,r)}))),this},add:function(e,n){return e?("string"==typeof e&&(e=compromise_numbers_Q(e)),this.forEach((t=>{let r=compromise_numbers_G(t);if(null===r.num)return;r.num+=e;let a=compromise_numbers_I(r,t.has("#TextValue"),t.has("#Ordinal"));(t=t.not("#Currency")).replaceWith(a,!0),compromise_numbers_H(n,t,r)})),this):this},subtract:function(e,n){return this.add(-1*e,n)},increment:function(e){return this.add(1,e),this},decrement:function(e){return this.add(-1,e),this},romanNumerals:function(e){let n=this.match("#RomanNumeral").numbers();return"number"==typeof e&&(n=n.get(e)),n},normalize:function(){const e={"%":!0};return this.forEach((n=>{let t=compromise_numbers_G(n);if(null!==t.num&&t.suffix&&!0!==e[t.suffix]){let e=t.prefix||"";n=n.replaceWith(e+t.num+" "+t.suffix)}else;})),this},get:function(e){let n=[];return this.forEach((e=>{n.push(compromise_numbers_G(e).num)})),void 0!==e?n[e]||null:n||null}};compromise_numbers_Z.toNice=compromise_numbers_Z.toLocaleString,compromise_numbers_Z.isBetween=compromise_numbers_Z.between,compromise_numbers_Z.minus=compromise_numbers_Z.subtract,compromise_numbers_Z.plus=compromise_numbers_Z.add,compromise_numbers_Z.equals=compromise_numbers_Z.isEqual;var compromise_numbers_J=compromise_numbers_Z;const compromise_numbers_X=compromise_numbers_C,compromise_numbers_=function(e){let n=compromise_numbers_X(e).num;return"number"==typeof n?n/100:null};var compromise_numbers_ee={get:function(e){let n=[];return this.forEach((e=>{let t=compromise_numbers_(e);null!==t&&n.push(t)})),void 0!==e?n[e]||null:n||null},json:function(e){let n=null;"number"==typeof e&&(n=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let t=[];return this.forEach((n=>{let r=n.json(e)[0],a=compromise_numbers_(n);if(r.number=a,null!==a){let e=100*a;r.textNumber=`${e} percent`,r.cardinal=`${e}%`}t.push(r)})),null!==n?t[n]||{}:t},toFraction:function(){return this.forEach((e=>{let n=compromise_numbers_(e);if(null!==n){n*=100,n=Math.round(100*n)/100;let t=`${n}/100`;this.replace(e,t)}})),this}},compromise_numbers_ne=[{dem:"american",name:"dollar",iso:"usd",sub:"cent",sym:["$","US$","U$"]},{name:"euro",iso:"eur",sub:"cent",sym:["€"]},{dem:"british",name:"pound",iso:"gbp",sub:"penny",alias:{sterling:!0},sym:["£"]},{name:"renminbi",iso:"cny",plural:"yuán",alias:{yuan:!0},sym:["元"]},{dem:"japanese",name:"yen",iso:"jpy",sub:"sen",sym:["¥","円","圓"]},{dem:"swedish",name:"krona",iso:"sek",sub:"öre",alias:{ore:!0,kronor:!0},sym:["kr"]},{dem:"estonian",name:"kroon",iso:"eek",sub:"sent",sym:["kr"]},{dem:"norwegian",name:"krone",iso:"nok",sub:"øre",sym:["kr"]},{dem:"icelandic",name:"króna",iso:"isk",sym:["kr"]},{dem:"danish",name:"krone",iso:"dkk",sub:"øre",sym:["kr."]},{dem:"zambian",name:"kwacha",iso:"zmw",sub:"ngwee",sym:["K"]},{dem:"malawian",name:"kwacha",iso:"mwk",sub:"tambala",sym:["K"]},{dem:"greek",name:"drachma",iso:"grd",sub:"leptοn",sym:["Δρχ.","Δρ.","₯"]},{dem:"eastern caribbean",name:"dollar",iso:"xcd",sub:"cent",sym:["$"]},{dem:"finnish",name:"markka",iso:"fim",sub:"penni",sym:["mk"]},{dem:"polish",name:"złoty",iso:"pln",sub:"grosz",sym:["zł"]},{dem:"slovenian",name:"tolar",iso:"sit",sub:"stotin",sym:[]},{dem:"australian",name:"dollar",iso:"aud",sub:"cent",sym:["$","A$","AU$"]},{dem:"deutsche",name:"mark",iso:"dem",sub:"pfennig",sym:["DM"]},{dem:"thai",name:"baht",iso:"thb",sub:"satang",sym:["฿"]},{dem:"canadian",name:"dollar",iso:"cad",sub:"cent",sym:["$","Can$","C$","CA$","CAD"]},{dem:"mexican",name:"peso",iso:"mxn",sub:"centavo",sym:["$","Mex$"]},{dem:"spanish",name:"peseta",iso:"esp",sub:"céntimo",sym:["Pta"]},{dem:"new zealand",name:"dollar",iso:"nzd",sub:"cent",sym:["$","NZ$"]},{dem:"chilean",name:"peso",iso:"clp",sub:"centavo",sym:["Cifrão","$"]},{dem:"nigerian",name:"naira",iso:"ngn",sub:"kobo",sym:["₦"]},{dem:"austrian",name:"schilling",iso:"ats",sub:"groschen",sym:["S","öS"]},{dem:"guatemalan",name:"quetzal",iso:"gtq",sub:"centavo",sym:["Q"]},{dem:"philippine",name:"peso",iso:"php",sub:"sentimo",sym:["₱"]},{dem:"hungarian",name:"forint",iso:"huf",sym:["Ft"]},{dem:"russian",name:"ruble",iso:"rub",sub:"kopeyka",sym:["₽","руб","р."]},{dem:"kuwaiti",name:"dinar",iso:"kwd",sub:"fils",sym:["د.ك","KD"]},{dem:"israeli",name:"new shekel",iso:"ils",sub:"agora",sym:["₪"]},{dem:"latvian",name:"lats",iso:"lvl",sub:"santīms",sym:["Ls"]},{dem:"kazakhstani",name:"tenge",iso:"kzt",sub:"tıyn",sym:["₸"]},{dem:"iraqi",name:"dinar",iso:"iqd",sub:"fils",sym:["د.ع"]},{dem:"bahamian",name:"dollar",iso:"bsd",sub:"cent",sym:["$","B$"]},{dem:"seychellois",name:"rupee",iso:"scr",sub:"cent",sym:["SCR","SR"]},{dem:"albanian",name:"lek",iso:"all",sub:"qindarkë",sym:["L"]},{dem:"bulgarian",name:"lev",iso:"bgn",sub:"stotinka",sym:["лв."]},{dem:"irish",name:"pound",iso:"iep",sym:["£","IR£"]},{name:"cfp franc",iso:"xpf",sym:["f"]},{dem:"south african",name:"rand",iso:"zar",sub:"cent",sym:["R"]},{dem:"south korean",name:"won",iso:"krw",sub:"jeon",plural:"won",sym:["₩"]},{dem:"north korean",name:"won",iso:"kpw",sub:"chon",plural:"won",sym:["₩"]},{dem:"portuguese",name:"escudo",iso:"pte",sub:"centavo",sym:[]},{dem:"ghanaian",name:"cedi",iso:"ghs",sub:"pesewa",sym:["GH₵"]},{dem:"hong kong",name:"dollar",iso:"hkd",sub:"毫",sym:["$"]},{dem:"new taiwan",name:"dollar",iso:"twd",sub:"dime",sym:["NT$"]},{dem:"east german",name:"mark",iso:"ddm",sub:"pfennig",sym:["M"]},{dem:"namibian",name:"dollar",iso:"nad",sub:"cent",sym:["$"]},{dem:"malaysian",name:"ringgit",iso:"myr",sub:"sen",sym:["RM"]},{dem:"swiss",name:"franc",iso:"chf",sym:["Rp."]},{dem:"panamanian",name:"balboa",iso:"pab",sub:"centésimo",sym:["B/."]},{dem:"indonesian",name:"rupiah",iso:"idr",sub:"sen",sym:["Rp"]},{dem:"brunei",name:"dollar",iso:"bnd",sub:"sen",sym:["$","B$"]},{dem:"venezuelan",name:"bolívar",iso:"vef",sub:"céntimo",sym:["Bs.F","Bs."]},{dem:"macedonian",name:"denar",iso:"mkd",sub:"deni",sym:["den"]},{dem:"mauritanian",name:"ouguiya",iso:"mru",sub:"khoums",sym:["UM"]},{dem:"argentine",name:"peso",iso:"ars",sub:"centavo",sym:["$"]},{dem:"libyan",name:"dinar",iso:"lyd",sub:"dirham",sym:["LD","ل.د"]},{dem:"jordanian",name:"dinar",iso:"jod",sub:"dirham",sym:["د.أ"]},{dem:"french",name:"franc",iso:"frf",sub:"centime",sym:["F","Fr","FF","₣"]},{dem:"syrian",name:"pound",iso:"syp",sub:"piastre",sym:["LS","£S"]},{dem:"belize",name:"dollar",iso:"bzd",sub:"cent",sym:["$"]},{dem:"saudi",name:"riyal",iso:"sar",sub:"halalah",sym:["SAR","ر.س"," ﷼"]},{dem:"surinamese",name:"dollar",iso:"srd",sub:"cent",sym:["$"]},{dem:"singapore",name:"dollar",iso:"sgd",sub:"cent",sym:["S$","$"]},{dem:"nepalese",name:"rupee",iso:"npr",sub:"paisa",sym:["रु ₨","Re"]},{dem:"nicaraguan",name:"córdoba",iso:"nio",sub:"centavo",sym:["C$"]},{dem:"bangladeshi",name:"taka",iso:"bdt",sub:"poysha",sym:["৳"]},{dem:"indian",name:"rupee",iso:"inr",sub:"paisa",sym:["₹"]},{dem:"maldivian",name:"rufiyaa",iso:"mvr",sub:"laari",sym:["Rf","MRf","MVR",".ރ "]},{dem:"sri lankan",name:"rupee",iso:"lkr",sub:"cents",sym:["Rs","රු","ரூ"]},{dem:"bhutanese",name:"ngultrum",iso:"btn",sub:"chhertum",sym:["Nu."]},{dem:"turkish",name:"lira",iso:"try",sub:"kuruş",sym:["YTL"]},{dem:"serbian",name:"dinar",iso:"rsd",sub:"para",sym:["din","дин"]},{dem:"bosnia and herzegovina",name:"convertible mark",iso:"bam",sub:"fening",sym:["KM"]},{dem:"botswana",name:"pula",iso:"bwp",sub:"thebe",sym:["p"]},{dem:"swazi",name:"lilangeni",iso:"szl",sub:"cent",sym:["L","E"]},{dem:"lithuanian",name:"litas",iso:"ltl",sub:"centas",sym:["Lt","ct"]},{dem:"mauritian",name:"rupee",iso:"mur",sub:"cent",sym:["₨"]},{dem:"pakistani",name:"rupee",iso:"pkr",sub:"paisa",sym:["₨"]},{dem:"maltese",name:"lira",iso:"mtl",sub:"cent",sym:["₤","Lm"]},{dem:"cypriot",name:"pound",iso:"cyp",sub:"cent",sym:["£"]},{dem:"moldovan",name:"leu",iso:"mdl",sym:["l"]},{dem:"croatian",name:"kuna",iso:"hrk",sub:"lipa",sym:["kn"]},{dem:"afghan",name:"afghani",iso:"afn",sub:"pul",sym:["؋","Af","Afs"]},{dem:"ecuadorian",name:"sucre",iso:"ecs",sub:"centavo",sym:["S/."]},{dem:"sierra leonean",name:"leone",iso:"sll",sub:"cent",sym:["Le"]}];const compromise_numbers_te=compromise_numbers_ne,compromise_numbers_re=compromise_numbers_C,compromise_numbers_ae={};let compromise_numbers_ie={};compromise_numbers_te.forEach((e=>{e.sym.forEach((n=>{compromise_numbers_ae[n]=compromise_numbers_ae[n]||e.iso})),compromise_numbers_ae[e.iso]=compromise_numbers_ae[e.iso]||e.iso,e.sub&&(compromise_numbers_ie[e.sub]=!0)}));let compromise_numbers_se=`(${Object.keys(compromise_numbers_ie).join("|")})`;const compromise_numbers_oe=compromise_numbers_Y,compromise_numbers_ue=function(e){let n=0,t=e.match(`and #Money+ ${compromise_numbers_se}`);if(t.found){e=e.not(t);let r=compromise_numbers_re(t.match("#Value+"));r&&r.num&&(n=r.num/100)}let r=compromise_numbers_re(e),a=r.num||0;a+=n;let i=((s=r).suffix&&compromise_numbers_ae.hasOwnProperty(s.suffix)?compromise_numbers_te.find((e=>e.iso===compromise_numbers_ae[s.suffix])):s.prefix&&compromise_numbers_ae.hasOwnProperty(s.prefix)?compromise_numbers_te.find((e=>e.iso===compromise_numbers_ae[s.prefix])):null)||function(e){let n=e.match("#Currency+");n.nouns().toSingular();let t=n.text("reduced");return compromise_numbers_te.find((e=>(t===`${e.dem} ${e.name}`||t===e.iso||t===e.sub||t===e.name||!(!e.alias||!0!==e.alias[t]))&&e))}(e)||{};var s;let o="";return i&&i.sym&&(o=i.sym[0],a&&e.has(`${compromise_numbers_se}`)&&(a/=100)),{num:a,iso:i.iso,demonym:i.dem,currency:i.name,plural:i.plural,symbol:o}},compromise_numbers_le=function(e=""){return e.replace(/\w\S*/g,(function(e){return e.charAt(0).toUpperCase()+e.substr(1).toLowerCase()}))};var compromise_numbers_me={get:function(e){let n=[];return this.forEach((e=>{n.push(compromise_numbers_ue(e))})),void 0!==e?n[e]||null:n||null},currency:function(e){let n=[];return this.forEach((e=>{let t=compromise_numbers_ue(e);t&&n.push(t)})),"number"==typeof e?n[e]||null:n||null},json:function(e){let n=null;"number"==typeof e&&(n=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let t=[];return this.forEach((n=>{let r=n.json(e)[0],a=compromise_numbers_ue(n);if(r.number=a.num,a.iso&&(r.iso=a.iso.toUpperCase(),r.symbol=a.symbol,r.currency=compromise_numbers_le(a.demonym)+" "+compromise_numbers_le(a.currency)),r.textFmt=compromise_numbers_oe(a,!0,!1),a.currency){let e=a.currency;1!==a.num&&(e=a.plural||e+"s"),r.textFmt+=" "+e}t.push(r)})),null!==n?t[n]||{}:t}},compromise_numbers_ce={};const compromise_numbers_he=compromise_numbers_P,compromise_numbers_fe=compromise_numbers_q;compromise_numbers_ce.toText=function(e){if(!e.numerator||!e.denominator)return"";let n=compromise_numbers_he(e.numerator),t=compromise_numbers_fe(e.denominator);return 2===e.denominator&&(t="half"),n&&t?(1!==e.numerator&&(t+="s"),`${n} ${t}`):""},compromise_numbers_ce.textCardinal=function(e){if(!e.numerator||!e.denominator)return"";return`${compromise_numbers_he(e.numerator)} out of ${compromise_numbers_he(e.denominator)}`},compromise_numbers_ce.toDecimal=function(e){return e.decimal};const compromise_numbers_de=compromise_numbers_v,compromise_numbers_ye=compromise_numbers_ce,compromise_numbers_pe={get:function(e){let n=[];return this.forEach((e=>{n.push(compromise_numbers_de(e))})),void 0!==e?n[e]||null:n||null},toDecimal(){return this.forEach((e=>{let n=compromise_numbers_de(e);if(n){let t=compromise_numbers_ye.toDecimal(n);e.replaceWith(String(t),!0),e.tag("NumericValue"),e.unTag("Fraction")}})),this},json:function(e){let n=null;"number"==typeof e&&(n=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let t=[];return this.forEach((n=>{let r=n.json(e)[0],a=compromise_numbers_de(n)||{},i=compromise_numbers_ye.toDecimal(a);r.numerator=a.numerator,r.denominator=a.denominator,r.number=i,r.textOrdinal=compromise_numbers_ye.toText(a),r.textCardinal=compromise_numbers_ye.textCardinal(a),t.push(r)})),null!==n?t[n]||{}:t},normalize:function(){return this.forEach((e=>{let n=compromise_numbers_de(e);if(n&&"number"==typeof n.numerator&&"number"==typeof n.denominator){let t=`${n.numerator}/${n.denominator}`;this.replace(e,t)}})),this},toText:function(e){let n=[];return this.forEach((e=>{let n=compromise_numbers_de(e)||{},t=compromise_numbers_ye.toText(n);e.replaceWith(t,!0),e.tag("Fraction")})),void 0!==e?n[e]:n},toPercentage:function(){return this.forEach((e=>{let n=compromise_numbers_de(e);if(n.decimal||0===n.decimal){let t=100*n.decimal;t=Math.round(100*t)/100,this.replace(e,`${t}%`)}})),this}};compromise_numbers_pe.toNumber=compromise_numbers_pe.toDecimal;var compromise_numbers_be=compromise_numbers_pe;const compromise_numbers_ge=function(e){return e.match("(hundred|thousand|million|billion|trillion|quadrillion|quintillion|sextillion|septillion)").tag("#Multiple","fraction-tagger"),e.match("[(half|quarter)] of? (a|an)",0).tag("Fraction","millionth"),e.match("#Adverb [half]",0).tag("Fraction","nearly-half"),e.match("[half] the",0).tag("Fraction","half-the"),e.match("#Value (halves|halfs|quarters)").tag("Fraction","two-halves"),e.match("a #Ordinal").tag("Fraction","a-quarter"),e.match("(#Fraction && /s$/)").lookBefore("#Cardinal+$").tag("Fraction"),e.match("[#Cardinal+ #Ordinal] of .",0).tag("Fraction","ordinal-of"),e.match("[(#NumericValue && #Ordinal)] of .",0).tag("Fraction","num-ordinal-of"),e.match("(a|one) #Cardinal?+ #Ordinal").tag("Fraction","a-ordinal"),e.match("#Cardinal+ out? of every? #Cardinal").tag("Fraction","fraction-tagger"),e},compromise_numbers_xe=function(e){const n="money-tagger";e.match("#Money and #Money #Currency?").tag("Money","money-and-money"),e.match("#Money").not("#TextValue").match("/\\.[0-9]{3}$/").unTag("#Money","three-decimal money"),e.ifNo("#Value").match("#Currency #Verb").unTag("Currency","no-currency"),e.match("#Value #Currency [and] #Value (cents|ore|centavos|sens)",0).tag("Money",n);let t=e.match("[<num>#Value] [<currency>(mark|rand|won|rub|ore)]");return t.group("num").tag("Money",n),t.group("currency").tag("Currency",n),e};var compromise_numbers_$e=function(e){(e=compromise_numbers_xe(e)).match("the [/[0-9]+s$/]").tag("#Plural","number-tag"),e.match("half a? #Value").tag("Value","half-a-value"),e.match("#Value [and a (half|quarter)]",0).tag(["TextValue","#Fraction"],"value-and-a-half"),(e=compromise_numbers_ge(e)).match("#Cardinal and #Fraction #Fraction").tag("Value","number-tag")};const compromise_numbers_ve={mark:!0,sucre:!0,leone:!0,afghani:!0,rand:!0,try:!0,mop:!0,won:!0,all:!0,rub:!0,eek:!0,sit:!0,bam:!0,npr:!0,leu:!0};let compromise_numbers_we={kronor:"Currency"};compromise_numbers_ne.forEach((e=>{e.iso&&!compromise_numbers_ve[e.iso]&&(compromise_numbers_we[e.iso]=["Acronym","Currency"]);let n=e.name;if(n&&!compromise_numbers_ve[n]&&(compromise_numbers_we[n]="Currency",compromise_numbers_we[n+"s"]="Currency"),e.dem){let t=e.dem;compromise_numbers_we[`${t} ${n}`]="Currency",compromise_numbers_we[`${t} ${n}s`]="Currency"}e.sub&&(compromise_numbers_we[e.sub]="Currency")}));const compromise_numbers_ke=compromise_numbers_e,compromise_numbers_Ce=compromise_numbers_t,compromise_numbers_Oe=compromise_numbers_r,compromise_numbers_Ve=compromise_numbers_a,compromise_numbers_Fe=compromise_numbers_J,compromise_numbers_Me=compromise_numbers_ee,compromise_numbers_Ee=compromise_numbers_me,compromise_numbers_Ne=compromise_numbers_be,compromise_numbers_Pe=compromise_numbers_$e,compromise_numbers_ze={Fraction:{isA:["Value"]},Multiple:{isA:"Value"}},compromise_numbers_Ae=compromise_numbers_we;var compromise_numbers_je=function(e,n){n.addWords(compromise_numbers_Ae),n.addTags(compromise_numbers_ze),n.postProcess(compromise_numbers_Pe);class t extends e{}Object.assign(t.prototype,compromise_numbers_Fe);class r extends t{}Object.assign(r.prototype,compromise_numbers_Ee);class a extends t{}Object.assign(a.prototype,compromise_numbers_Ne);class i extends t{}Object.assign(i.prototype,compromise_numbers_Me);const s={numbers:function(e){let n=compromise_numbers_Ce(this,e);return new t(n.list,this,this.world)},percentages:function(e){let n=compromise_numbers_Ve(this,e);return new i(n.list,this,this.world)},fractions:function(e){let n=compromise_numbers_Oe(this,e);return new a(n.list,this,this.world)},money:function(e){let n=compromise_numbers_ke(this,e);return new r(n.list,this,this.world)}};return s.values=s.numbers,s.percents=s.percentages,Object.assign(e.prototype,s),e};/* harmony default export */ const compromise_numbers = (compromise_numbers_je);

;// ./node_modules/compromise-sentences/builds/compromise-sentences.mjs
var compromise_sentences_e=(/* unused pure expression or super */ null && ({NounPhrase:{notA:["VerbPhrase","AdjectivePhrase"],color:"blue"},VerbPhrase:{notA:["AdjectivePhrase","NounPhrase"],color:"green"},AdjectivePhrase:{notA:["VerbPhrase","NounPhrase"],color:"magenta"},Subordinate:{notA:[]}}));var compromise_sentences_t=function(e){e.match("#Noun").tag("NounPhrase"),e.match("#Verb").tag("VerbPhrase"),e.match("(this|that|those|these)").tag("NounPhrase"),e.match("#Adjective+ #NounPhrase").tagSafe("NounPhrase"),e.match("#NounPhrase #Adjective+").tagSafe("NounPhrase"),e.match("#Value #NounPhrase").tag("NounPhrase"),e.match("#Determiner #NounPhrase").tag("NounPhrase"),e.match("#Determiner #Adverb+? #Adjective+ #NounPhrase").tag("NounPhrase"),e.match("(many|most|all|one|some|plenty) of #NounPhrase").tag("NounPhrase"),e.match("such a #NounPhrase").tag("NounPhrase"),e.match("#VerbPhrase #Adverb+").tagSafe("VerbPhrase"),e.match("#Adverb+ #VerbPhrase").tagSafe("VerbPhrase"),e.match("#Auxiliary+ #VerbPhrase").tagSafe("VerbPhrase"),e.match("#VerbPhrase no").tagSafe("VerbPhrase"),e.match("not #VerbPhrase").tagSafe("VerbPhrase"),e.match("#VerbPhrase [that]",0).unTag("NounPhrase"),e.match("#VerbPhrase #Conjunction #VerbPhrase").tagSafe("VerbPhrase"),e.match("(who|what|which)").tag("NounPhrase"),e.match("#Adverb+ #Adjective").tagSafe("AdjectivePhrase"),e.match("#Adjective").tagSafe("AdjectivePhrase"),e.match("#Value").tagSafe("NounPhrase"),e.match("#Date").tagSafe("NounPhrase"),e.match("#Date at #Date").tagSafe("NounPhrase")},compromise_sentences_r={prepend:function(e){return this.forEach((t=>{let r=t.match("^.");r.not("#ProperNoun").toLowerCase(),r._prepend(e),r.terms(0).toTitleCase()})),this},append:function(e){let t=/[.?!]\s*$/.test(e);return this.forEach((r=>{let s=r.match(".$"),o=s.termList(0),n=o.post;!0===t&&(n=""),s._append(e+n),o.post=" "})),this}};var compromise_sentences_s=function(e){let t=e.clone(!0);return 1===t.length?t:(t=t.if("#Verb"),1===t.length?t:(t=t.ifNo("(after|although|as|because|before|if|since|than|that|though|when|whenever|where|whereas|wherever|whether|while|why|unless|until|once)"),t=t.ifNo("^even (if|though)"),t=t.ifNo("^so that"),t=t.ifNo("^rather than"),t=t.ifNo("^provided that"),1===t.length?t:(t=t.ifNo("(that|which|whichever|who|whoever|whom|whose|whomever)"),1===t.length?t:(t=t.ifNo("(despite|during|before|through|throughout)"),1===t.length?t:(0===t.length&&(t=e),t.eq(0))))))};var compromise_sentences_o=function(e){let t=e.clauses(),r=compromise_sentences_s(t),o=r.match("#Determiner? (#Noun|#Adjective)+").if("#Noun"),n=r.verbs().eq(0);return{subject:o.eq(0),verb:n,object:n.lookAhead(".*")}},compromise_sentences_n={json:function(e){let t=null;"number"==typeof e&&(t=e,e=null),e=e||{text:!0,normal:!0,trim:!0,terms:!0};let r=[];return this.forEach((t=>{let s=t._json(e)[0],n=compromise_sentences_o(t);s.subject=n.subject.json(e)[0],s.verb=n.verb.json(e)[0],s.object=n.object.json(e)[0],r.push(s)})),null!==t?r[t]:r}},compromise_sentences_a={toNegative:function(){return this.forEach((e=>{let t=compromise_sentences_o(e),r=t.verb.clone();r=r.verbs().toNegative(),t.verb.replaceWith(r,!1)})),this},toPositive:function(){return this.forEach((e=>{let t=compromise_sentences_o(e),r=t.verb.clone();r=r.verbs().toPositive(),t.verb.replaceWith(r,!1)})),this}};var compromise_sentences_h=function(e){let t=e.post(),r=e.clauses();return!0===/\?/.test(t)||!/\.\.$/.test(e.out("text"))&&((!e.has("^#QuestionWord")||!e.has("#Comma"))&&(!!e.has("^#QuestionWord")||(!!e.has("^(do|does|did|is|was|can|could|will|would|may) #Noun")||(!!e.has("^(have|must) you")||(!!r.has("^#QuestionWord")||!!r.has("(do|does|is|was) #Noun+ #Adverb? (#Adjective|#Infinitive)$"))))))},compromise_sentences_i={isQuestion:function(){return this.filter((e=>compromise_sentences_h(e)))},isExclamation:function(){return this.filter((e=>e.lastTerm().termList(0).hasPost("!")))},isStatement:function(){return this.filter((e=>{let t=e.lastTerm().termList(0);return!t.hasPost("?")&&!t.hasPost("!")}))},toExclamation:function(){return this.post("!"),this},toQuestion:function(){return this.post("?"),this},toStatement:function(){return this.post("."),this}};var compromise_sentences_c={toPastTense:function(){return this.forEach((e=>{if(e.has("#PastTense"))return;let t=compromise_sentences_o(e),r=t.verb.clone();if(!function(e){return!!e.has("(could|should|would|may|can|must)")}(r)?(r=r.verbs().toPastTense(),t.verb.replaceWith(r,!1)):(r=r.verbs().toParticiple(),t.verb.replaceWith(r,!1)),t.object&&t.object.found&&t.object.has("#PresentTense")){let e=t.object.verbs();e=e.filter((e=>!e.lookBehind("to$").found)),e.if("#PresentTense").notIf("#Gerund").verbs().toPastTense()}})),this},toParticiple:function(){return this.forEach((e=>{if(e.has("has #Participle"))return;let t=compromise_sentences_o(e),r=t.verb.clone();if(r=r.verbs().toParticiple(),t.verb.replaceWith(r,!1),t.object&&t.object.found&&t.object.has("#PresentTense")){t.object.verbs().if("#PresentTense").verbs().toParticiple()}})),this},toPresentTense:function(){return this.forEach((e=>{let t=compromise_sentences_o(e),r=t.verb.lookBehind("(i|we) (#Adverb|#Verb)?$").found,s=t.verb.clone();if(s=r?s.has("(is|was|am|be)")?s.replace("will? (is|was|am|be)","am"):s.verbs().toInfinitive():s.verbs().toPresentTense(),t.verb.replaceWith(s,!1),t.object&&t.object.found&&t.object.has("#PastTense")){t.object.verbs().if("#PastTense").notIf("#Gerund").verbs().toPresentTense()}})),this},toFutureTense:function(){return this.forEach((e=>{let t=compromise_sentences_o(e),r=t.verb.clone();if(r=r.verbs().toFutureTense(),t.verb.replaceWith(r,!1),t.object&&t.object.found&&t.object.has("(#PastTense|#PresentTense)")){let e=t.object.verbs();e=e.if("(#PastTense|#PresentTense)").notIf("#Gerund"),e.forEach((e=>{!0===e.lookBehind("(that|which|who|whom)$").found?e.verbs().toPresentTense():e.verbs().toInfinitive()}))}})),this},subjects:function(){return this.map((e=>compromise_sentences_o(e).subject))},isPassive:function(){return this.if("was #Adverb? #PastTense #Adverb? by")}},compromise_sentences_u={phrases:function(){let e=[];return this.forEach((t=>{t=(t=(t=t.splitOn("#VerbPhrase+")).splitOn("#NounPhrase+")).splitOn("#AdjectivePhrase+"),e=e.concat(t.list)})),this.buildFrom(e)}};const compromise_sentences_l=Object.assign({},compromise_sentences_r,compromise_sentences_n,compromise_sentences_a,compromise_sentences_i,compromise_sentences_c,compromise_sentences_u);var compromise_sentences_b=function(r,s){s.addTags(compromise_sentences_e),s.postProcess(compromise_sentences_t);class o extends r{constructor(e,t,r){super(e=e.map((e=>e.clone(!0))),t,r)}}return compromise_sentences_l.questions=compromise_sentences_l.isQuestion,compromise_sentences_l.exclamations=compromise_sentences_l.isExclamation,compromise_sentences_l.statements=compromise_sentences_l.isStatement,compromise_sentences_l._prepend=o.prototype.prepend,compromise_sentences_l._append=o.prototype.append,compromise_sentences_l._json=o.prototype.json,Object.assign(o.prototype,compromise_sentences_l),o.prototype.buildFrom=function(e){return e=e.map((e=>e.clone(!0))),new o(e,this,this.world)},o.prototype.toDoc=function(){return r.prototype.buildFrom(this.list)},r.prototype.sentences=function(e){let t=[];this.list.forEach((e=>{t.push(e.fullSentence())}));let r=new o(t,this,this.world);return"number"==typeof e&&(r=r.get(e)),r},r};/* harmony default export */ const compromise_sentences = ((/* unused pure expression or super */ null && (compromise_sentences_b)));

;// ./src/bimbofy.js

const dict = data.dict
//import nearly from 'nearly'
//const data = require('./data.js')
;
//const metaphone = require('talisman/phonetics/metaphone')

// .default is needed after running webpack for some reason
// Note that .default can't be used if using this file without webpacking first




compromise.extend(compromise_numbers)

class FrequencyLog {
    constructor() {
        this.lastLike = 2
    }

    allowLike() {
        if (this.lastLike > 1) {
            this.lastLike = 0
            return true
        }
        this.lastLike += 1
        return false
    }
}

function getLeadingWhitespace(text) {
    let noWhiteSpace = text.trimStart()
    return text.substr(0, text.length - noWhiteSpace.length)
}

function getTrailingWhitespace(text) {
    let noWhiteSpace = text.trimEnd()
    return text.substr(noWhiteSpace.length, text.length)
}

/**
 * @param {double} bf - BimboFactor, a value between 0 and 1 describing the current level of bimbofication.
 */
function bimbofy(inputText, bf) {
    // Remove whitespace
    let text = inputText.trim()

    if (text === "") return inputText;
    // Replace curly quotes in text
    text = text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');

    text = nlpProcessing(text, bf)

    text = manualProcessing(text, bf)

    // Restore leading whitespace
    let outputText = `${getLeadingWhitespace(inputText)}${text}${getTrailingWhitespace(inputText)}`
    return outputText
}

function nlpProcessing(inputText, bf) {
    let fqLog = new FrequencyLog()

    let text = inputText

    // NATURAL LANGUAGE PROCESSING LIBRARY
    let doc = compromise(text)

    if (bf > 0.5) {
        doc.contractions().contract()
    }
    {
        let rand = Math.random()
        // Begin and end sentences
        // BUG: Disabled because sentences that start with a quotation mark has an extra quotation mark inserted
        doc.sentences().forEach((match) => {
            match.replace('"', '')
            let likelihood = 0.5
            if (match.wordCount() <= 3) likelihood *= 0
            else if (match.wordCount() <= 5) likelihood *= 0.5

            if (Math.random() < likelihood * bf) {
                //console.log("Match:", match.data()[0].text)
                let end = pickRandomWeighted([
                    {spelling: 'and stuff', weight: 1},
                    {spelling: 'or whatever', weight: 1},
                    {spelling: 'you know', weight: 1},
                ]).spelling
                match.append(end)
            }
        })
        doc.match('#TitleCase').forEach((match) => {
            //match.out('debug')
        })
        // EndQuotation doesn't seem to match anything.
        doc.match('#Verb #Noun').forEach((match) => {
            if (Math.random() < 0.3 * bf) {
                let rwBefore = pickRandomWeighted([
                    {spelling: 'basically', weight: 1},
                    {spelling: 'totally', weight: 1},
                    {spelling: 'so', weight: 1}
                ]).spelling
                let matchText = match.data()[0].text
                if (startsWithUppercase(matchText)) {
                    rwBefore = capitalizeFirstLetter(rwBefore)
                }
                //console.log("1:", match.data()[0])
                match.prepend(rwBefore)
            }
        })
        doc.match('!#EndQuotation [#Conjunction] #Verb').forEach((match) => {
            if (Math.random() < 0.3 * bf) {
                let rw = pickRandomWeighted([
                    {spelling: 'basically', weight: 1},
                    {spelling: 'totally', weight: 1},
                    {spelling: 'so', weight: 1}
                ]).spelling
                //console.log("2:", match.data()[0])
                match.append(rw)
            }
        })

        // Simulate number confusion by changing large numbers
        doc.numbers().greaterThan(20).forEach((match) => {
            let value = match.numbers().json()[0].number
            let newValue = Math.round(value - ((value / 2) * bf) + value * Math.random() * bf)
            //console.log(value);
            if (newValue >= 10000) {
                if (bf > 0.8) {
                    match.replace("lots")
                } else if (bf > 0.6) {
                    simplify(match, newValue, 1000)
                } else if (bf > 0.5) {
                    simplify(match, newValue, 100)
                }
            } else if (newValue > 1000) {
                if (bf > 0.7) {
                    simplify(match, newValue, 1000)
                } else if (bf > 0.5) {
                    simplify(match, newValue, 100)
                }
            } else if (newValue > 100) {
                if (bf > 0.7) {
                    simplify(match, newValue, 100)
                }
            } else if (newValue > 20) {
                if (bf > 0.8) {
                    simplify(match, newValue, 10)
                }
            }

        })

        // Spell out numbers
        doc.numbers().forEach((match) => {
            //console.log(match.text());
            if (bf > 0.5) {
                match.numbers().toText()
            }
        })

        // Country girl speech: giving -> givin'
        doc.not('#Verb$').match('#Verb').match('_ing').forEach((match) => {
            if (Math.random() < bf) {
                let w = match.data()[0].normal
                match.replaceWith(w.replace('ing', 'in\''))
                //console.log(match.data()[0]);
            }
        })
        //doc.match('(are|were|was)').insertAfter('sooo');
        // Match verbs not followed by "it"
        // Make sure the web is not at end of sentence
        // Match on the verb itself
        doc.not('#Verb$').match('[#Verb] !(it|you|like|#Conjunction)').forEach((match) => {
            //console.log(match.text(), fqLog.lastLike);
            if (fqLog.allowLike() && Math.random() < 0.5 * bf) {
                let rw = pickRandomWeighted([
                    {spelling: ', like, ', weight: 0.7},
                    {spelling: ', like whatever, ', weight: 0.1}
                ]).spelling
                match.post(rw)
                //match.append(rw)//.insertAfter(rw);
            }
        })
        doc.not('^#Adjective').match('#Adjective').forEach((match) => {
            // Don't insert before words beginning with quotation marks
            // Words might start with a space, so checking for any quotations
            if (!match.data()[0].text.includes('"')) {
                //console.log("Adj:", match.data()[0].text);
                let rw = pickRandomWeighted([
                    {spelling: 'literally', weight: 0.5},
                    //{spelling: 'totally', weight: 1},
                    {spelling: 'actually', weight: 0.5},
                    {spelling: 'basically', weight: 1},
                    {spelling: 'absolutely', weight: 1},
                    {spelling: 'you know,', weight: 1}
                ]).spelling
                let rw2 = pickRandomWeighted([
                    {spelling: 'um', weight: 0.4},
                    {spelling: 'uh,', weight: 1}
                ]).spelling
                let rw3 = pickRandomWeighted([
                    {spelling: 'kinda', weight: 1},
                    {spelling: 'sorta', weight: 1},
                ]).spelling

                if (Math.random() < 0.2 * bf) {
                    match.insertBefore(rw2);
                }
                if (Math.random() < 0.3 * bf) {
                    match.insertBefore(rw3);
                }
                if (Math.random() < 0.6 * bf) {
                    match.insertBefore(rw);
                }

            }
        })
        // Replace "I am" as long as it is not at the start of a sentence.
        doc.sentences().not("^(I am|I'm)").match("(I am|I'm)").forEach((match) => {
            if (Math.random() < 2 * bf - 1) {
                match.replaceWith("me is")
            }
        })
    }
    text = doc.out('text')
    return text
}

function manualProcessing(inputText, bf) {
    // MANUAL PROCESSING

    // Remove whitespace
    let text = inputText.trim()
    // Split text on word boundaries
    let words = text.split(/\b/g)

    // Iterate over all words
    for (let i = 0; i < words.length; i++){
        // PREPARATION
        let word = words[i]
        if (word.length === 0) continue

        // Remove capitalization. Save it for later.
        let capitalLetter = false
        let capitalAll = false
        if (startsWithUppercase(word)) capitalLetter = true
        if (word.slice(-1) === word.slice(-1).toUpperCase() && word.length > 1) capitalAll = true
        word = word.toLowerCase()

        // Remove plural form. Save it for later.
        let isSingular = false;
        let singular = pluralize_default()(word, 1)
        if (singular === word) isSingular = true
        if (word !== "s") word = singular //Ignore lonely 's or they are removed

        // DICTIONARY MISSPELLING
        // If there is a misspelling, misspell it
        let spelling = word;
        if (Math.random() < bf * 0.5) {
            spelling = pickSpelling(word)
        }
        let isSynonym = spelling !== word // Remember if we changed the word.

        // Replace underscores in dict with spaces
        if (spelling !== word) {
            word = spelling.replace('_', ' ')
        }

        // RESTORE
        // Restore capital letter if any
        if (capitalLetter) word = capitalizeFirstLetter(word)
        if (capitalAll) word = word.toUpperCase()
        // Restore pluralization
        if (!isSingular) word = pluralize_default()(word, 2)

        // REGEXP MISSPELLING.
        // Re-pluralization can't handle misspelled words, so this is done after.
        // Also only misspell words that we did not find in dictionary.
        if (!isSynonym && Math.random() < bf * 0.5) {
            word = misspellByRule(word)
        }

        // Write back
        words[i] = word
    }
    //console.log(misspellByRule("summation"));

    // Join words and restore leading whitespace
    let outputText = `${getLeadingWhitespace(inputText)}${words.join('')}`

    return outputText
}

function pickSpelling(word) {
    if (!(word in dict)) return word
    let entry = dict[word]

    if (entry[0].constructor == Object) {
        let picked = pickRandomWeighted(entry)
        if ('synonym' in picked) {
            return pickSpelling(picked.synonym)
        }
        return picked.spelling
    } else { // Or not weighted, if word.constructor == String
        let index = Math.floor(Math.random() * dict[word].length)
        return entry[index]
    }
}

function pickRandomWeighted(weightedList) {
    let totalWeight = 0;
    for (let i = 0; i < weightedList.length; i++) {
        if (!("weight" in weightedList[i])) weightedList[i].weight = 1
        totalWeight += weightedList[i].weight
    }
    let rand = Math.random() * totalWeight
    for (let i = 0; i < weightedList.length; i++) {
        rand -= weightedList[i].weight
        if (rand < 0) return weightedList[i]
    }
    throw("Error picking a random weighted element.")
}

function pickRandom(list) {
    return list[Math.floor(Math.random()*list.length)];
}

function misspellByRule(string) {
    let lastChar = ""
    let output = ""
    //console.log(string);
    string = string.replace(/bility\b/, "ilty")
    string = string.replace(/tible\b/, "tidle")
    string = string.replace(/tes\b/, "ties")
    string = string.replace(/ces\b/, "cies")
    string = string.replace(/ges\b/, "gies")
    string = string.replace(/uter\b/, "tuer")
    string = string.replace(/\bth(?!i)/, "d") // th -> d, when not followed
    string = string.replace(/ph\B/, "f")
    string = string.replace(/ee/, "ea")
    string = string.replace(/ou/, "u")
    string = string.replace(/([sv])e\b/, "$1")
    string = string.replace(/([b-df-hj-npv-z])r\B/, "$1w") //brains -> bwains
    string = string.replace(/s\b/, "z") //brains -> brainz
    //console.log(string);

    for (let i = 0; i < string.length; i++) {
        let c = string.charAt(i);
        if (c === "." || c === "." || c === "!" || c === "?") {
            // Do nothing
        } else if (c === lastChar) { // Repeated character
            lastChar = c
            continue
        }
        lastChar = c
        output += c
    }
    //console.log(string, "->", output);
    return output
}

function replaceMaybe(string, regex, replacement, probability) {
    if (Math.random() < probability) {
        string = string.replace(regex, replacement)
    }
    return string
}

function simplify(match, value, factor) {
    let newValue = Math.floor(value/factor) * factor
    //console.log(value, newValue, factor);
    match.numbers().set(newValue)
}

function startsWithUppercase(word) {
    return word[0] === word[0].toUpperCase()
}

function capitalizeFirstLetter(word) {
    return word.charAt(0).toUpperCase() + word.slice(1)
}

// EXTERNAL MODULE: ./node_modules/seedrandom/index.js
var seedrandom = __webpack_require__(391);
;// ./src/main.js
/* unused harmony import specifier */ var main_pluralize;
/* unused harmony import specifier */ var nlp;
/* unused harmony import specifier */ var main_seedrandom;



//const data = require('./data.js')
const common_words = data.common_words // 20k most common words in english, all lower-case
;



function test() {
   let doc = nlp('He is cool.')
   doc.sentences().prepend('So i think')
   console.log(doc.text())
}



function iqToBimbofactor(iq) {
   let parsedIq = Number(iq)
   if (!Number.isFinite(parsedIq)) parsedIq = 140
   return Math.max(0, Math.min(1, (140 - parsedIq) / 100))
}

function word_complexity(word) {
   let nr_of_words = common_words.size

   let doc = nlp(word.toLowerCase())
   doc.normalize({possessives: true, plurals: true, verbs: true})
   word = doc.out('text')

   //console.log(word)

   let word_index = common_words.indexOf(word)
   let commonality = 0
   if (word_index == -1) {
      commonality = 10
   } else {
      commonality = word_index / 1000
   }
   return Math.log(1 + commonality * Math.max(1, word.length - 3))
}

function scramble_word(word, midOnly = true) {
   if (word.length < 4) return word

   let prefix = word.substr(0, 1)
   let mid = word.substr(0, word.length - 1).substr(1)
   let suffix = word.substr(word.length - 1, 1)

   let rng = main_seedrandom(word)

   if (midOnly) {
      let shuffledMid = mid.split('').sort(function(){return 0.5-rng()}).join('');
      //console.log("|" + prefix + shuffledMid + suffix + "|")
      return prefix + shuffledMid + suffix
   } else {
      let shuffled = word.split('').sort(function(){return 0.5-rng()}).join('');
      //console.log("|" + shuffled + "|")
      return shuffled
   }
}

function randomLetters(length, seed = Math.random()) {
   var result           = '';
   var characters       = 'abcdefghijklmnopqrstuvw';
   var charactersLength = characters.length;

   let rng = main_seedrandom(seed)
   for ( var i = 0; i < length; i++ ) {
      result += characters.charAt(Math.floor(rng() * charactersLength));
   }
   return result;
}

function bimbofactorToComplexity(bf) {
   return Math.max(0, 0.2 + (1 - bf) * 5)
}

function main_getLeadingWhitespace(text) {
   let noWhiteSpace = text.trimStart()
   return text.substr(0, text.length - noWhiteSpace.length)
}

function main_getTrailingWhitespace(text) {
   let noWhiteSpace = text.trimEnd()
   return text.substr(noWhiteSpace.length, text.length)
}

function scramble(inputText, bf) {
   let max_complexity = bimbofactorToComplexity(bf)
   // MANUAL PROCESSING

   // Remove whitespace
   let text = inputText.trim()
   if (text === "") return inputText;
   // Split text on word boundaries
   let words = text.split(/\b/g)

   // Iterate over all words
   for (let i = 0; i < words.length; i++){
      // PREPARATION
      let word = words[i]
      if (word.length < 4 || word.charAt(0) === ".") {
         continue
      }

      // Remove capitalization. Save it for later.
      let capitalLetter = false
      let capitalAll = false
      if (word[0] === word[0].toUpperCase()) capitalLetter = true
      if (word.slice(-1) === word.slice(-1).toUpperCase()) capitalAll = true
      word = word.toLowerCase()

      // Remove plural form. Save it for later.
      let isSingular = false;
      let singular = main_pluralize(word, 1)
      if (singular === word) isSingular = true
      if (word !== "s") word = singular //Ignore lonely 's or they are removed

      // SCRAMBLE WORD
      let complexity = word_complexity(word)
      //console.log(("|" + word + "|").padEnd(20), complexity.toFixed(3))
      if (complexity > max_complexity * 4) {
         word = randomLetters(word.length, word)
      } else if (complexity > max_complexity * 2) {
         word = scramble_word(word, false)
      } else if (complexity > max_complexity) {
         word = scramble_word(word, true)
      }

      // RESTORE
      // Restore capital letter if any
      if (capitalLetter) word = word.charAt(0).toUpperCase() + word.slice(1)
      if (capitalAll) word = word.toUpperCase()
      // Restore pluralization
      if (!isSingular) word = main_pluralize(word, 2)

      // Write back
      words[i] = word
   }

   // Join words and restore leading whitespace
   let outputText = `${main_getLeadingWhitespace(inputText)}${words.join('')}${main_getTrailingWhitespace(inputText)}`

   return outputText
}

;// ./src/userscript.js


const STORAGE_KEY = 'mispellUserscript.settings.v1'
const UI_ATTR = 'data-mispell-userscript-ui'
const DEFAULT_SETTINGS = {
   iq: 100,
   applyPageText: true,
   applyInputs: true,
   inputMode: 'enter',
   allowlist: '',
   blocklist: '',
}

const SKIP_TAGS = new Set([
   'script',
   'style',
   'code',
   'pre',
   'noscript',
   'svg',
   'math',
   'canvas',
   'textarea',
   'input',
   'select',
   'option',
   'button',
])
const TEXT_INPUT_TYPES = new Set([
   'email',
   'search',
   'tel',
   'text',
   'url',
])
const INPUT_MODES = new Set(['live', 'enter', 'blur'])

let settings = loadSettings()
let userscript_ui = null
let observer = null
let scanQueued = false
let textQueueTimer = 0

const originalText = new WeakMap()
const trackedTextNodes = new Set()
const selfMutatedTextNodes = new WeakSet()
const pendingTextNodes = []
const pendingTextNodeSet = new Set()
const inputTimers = new WeakMap()
const composingEditors = new WeakSet()
const selfEditingInputs = new WeakSet()

whenReady(init)

function whenReady(callback) {
   if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true })
   } else {
      callback()
   }
}

function init() {
   if (!document.documentElement) return
   createSettingsUi()
   bindInputHandlers()
   startPageObserver()
   applyRuntimeSettings({ scan: true })
}

function loadSettings() {
   let stored = {}
   try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}
   } catch (error) {
      stored = {}
   }
   return sanitizeSettings({ ...DEFAULT_SETTINGS, ...stored })
}

function saveSettings() {
   try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
   } catch (error) {
      // Private browsing and locked-down frames can reject localStorage writes.
   }
}

function sanitizeSettings(nextSettings) {
   const iq = Number(nextSettings.iq)
   const inputMode = INPUT_MODES.has(nextSettings.inputMode) ? nextSettings.inputMode : DEFAULT_SETTINGS.inputMode

   return {
      iq: clamp(Number.isFinite(iq) ? Math.round(iq) : DEFAULT_SETTINGS.iq, 40, 140),
      applyPageText: nextSettings.applyPageText !== false,
      applyInputs: nextSettings.applyInputs !== false,
      inputMode,
      allowlist: typeof nextSettings.allowlist === 'string' ? nextSettings.allowlist : '',
      blocklist: typeof nextSettings.blocklist === 'string' ? nextSettings.blocklist : '',
   }
}

function updateSettings(patch, options = {}) {
   settings = sanitizeSettings({ ...settings, ...patch })
   saveSettings()
   updateUiState()
   applyRuntimeSettings(options)
}

function clamp(value, min, max) {
   return Math.max(min, Math.min(max, value))
}

function getBimbofactor() {
   return iqToBimbofactor(settings.iq)
}

function transformText(text) {
   const bimbofactor = getBimbofactor()
   if (bimbofactor <= 0 || !text.trim()) return text

   try {
      return bimbofy(text, bimbofactor)
   } catch (error) {
      console.warn('[mispell userscript] Could not transform text:', error)
      return text
   }
}

function createSettingsUi() {
   const host = document.createElement('div')
   host.setAttribute(UI_ATTR, '')
   host.style.position = 'fixed'
   host.style.right = '16px'
   host.style.bottom = '16px'
   host.style.zIndex = '2147483647'
   host.style.pointerEvents = 'none'

   const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host
   root.innerHTML = `
      <style>
         :host {
            all: initial;
            color-scheme: light;
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
         }

         *, *::before, *::after {
            box-sizing: border-box;
         }

         .wrap {
            position: relative;
            width: min(288px, calc(100vw - 32px));
            color: #36232c;
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            pointer-events: auto;
         }

         .bubble {
            position: absolute;
            right: 0;
            bottom: 0;
            width: 42px;
            height: 42px;
            border: 1px solid rgba(188, 98, 132, 0.28);
            border-radius: 999px;
            background: #ffd7e7;
            color: #7f3452;
            box-shadow: 0 8px 24px rgba(54, 35, 44, 0.14);
            cursor: pointer;
            font: 700 12px/1 Inter, ui-sans-serif, system-ui, sans-serif;
            opacity: 0.62;
            transition: opacity 160ms ease, transform 180ms ease, box-shadow 180ms ease, background 180ms ease;
         }

         .bubble:hover,
         .bubble:focus-visible {
            opacity: 0.96;
            transform: translateY(-1px);
            box-shadow: 0 12px 26px rgba(54, 35, 44, 0.18);
            outline: none;
         }

         .panel {
            position: absolute;
            right: 0;
            bottom: 52px;
            width: 100%;
            max-height: 0;
            overflow: hidden;
            border: 1px solid rgba(188, 98, 132, 0);
            border-radius: 8px;
            background: rgba(255, 250, 252, 0.98);
            box-shadow: 0 14px 34px rgba(54, 35, 44, 0);
            opacity: 0;
            transform: translateY(8px) scale(0.98);
            transform-origin: bottom right;
            transition: max-height 220ms ease, opacity 180ms ease, transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
            pointer-events: none;
         }

         .wrap[data-open="true"] .panel {
            max-height: min(78vh, 560px);
            overflow: auto;
            border-color: rgba(188, 98, 132, 0.24);
            box-shadow: 0 18px 42px rgba(54, 35, 44, 0.2);
            opacity: 1;
            transform: translateY(0) scale(1);
            pointer-events: auto;
         }

         .content {
            display: grid;
            gap: 12px;
            padding: 12px;
         }

         .topline {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
         }

         .title {
            margin: 0;
            font-size: 13px;
            font-weight: 700;
            line-height: 1.2;
            color: #6e2e49;
         }

         .close {
            width: 28px;
            height: 28px;
            border: 0;
            border-radius: 6px;
            background: transparent;
            color: #9a5871;
            cursor: pointer;
            font: 700 18px/1 ui-sans-serif, system-ui, sans-serif;
         }

         .close:hover,
         .close:focus-visible {
            background: #ffeaf2;
            outline: none;
         }

         .field {
            display: grid;
            gap: 6px;
         }

         .label-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 10px;
            font-size: 12px;
            font-weight: 700;
            color: #5f2f43;
         }

         output {
            min-width: 34px;
            text-align: right;
            color: #8e3e5e;
            font-variant-numeric: tabular-nums;
         }

         input[type="range"] {
            width: 100%;
            accent-color: #d86a98;
         }

         details {
            border-top: 1px solid #f1d4de;
            padding-top: 8px;
         }

         summary {
            cursor: pointer;
            color: #7b4259;
            font-size: 12px;
            font-weight: 700;
         }

         .advanced {
            display: grid;
            gap: 10px;
            margin-top: 10px;
         }

         .check {
            display: flex;
            align-items: center;
            gap: 8px;
            color: #4f3540;
            font-size: 12px;
            line-height: 1.3;
         }

         select,
         textarea {
            width: 100%;
            border: 1px solid #e8c3d0;
            border-radius: 6px;
            background: #fff;
            color: #3d2932;
            font: 12px/1.35 ui-sans-serif, system-ui, sans-serif;
         }

         select {
            min-height: 30px;
            padding: 4px 8px;
         }

         textarea {
            min-height: 58px;
            resize: vertical;
            padding: 7px 8px;
         }

         .hint,
         .status {
            margin: 0;
            color: #7a6770;
            font-size: 11px;
            line-height: 1.35;
         }

         .actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
         }

         .action {
            min-height: 30px;
            border: 1px solid #e7bdcc;
            border-radius: 6px;
            background: #fff5f9;
            color: #763a54;
            cursor: pointer;
            font: 700 12px/1 ui-sans-serif, system-ui, sans-serif;
         }

         .action:hover,
         .action:focus-visible {
            background: #ffe7f0;
            outline: none;
         }
      </style>
      <div class="wrap" data-open="false">
         <section class="panel" aria-label="Mispell settings">
            <div class="content">
               <div class="topline">
                  <p class="title">Mispell</p>
                  <button class="close" type="button" aria-label="Collapse Mispell settings">x</button>
               </div>
               <label class="field">
                  <span class="label-row"><span>IQ</span><output id="mispell-iq-output">100</output></span>
                  <input id="mispell-iq" type="range" min="40" max="140" step="1" value="100" />
               </label>
               <details>
                  <summary>Advanced</summary>
                  <div class="advanced">
                     <label class="check">
                        <input id="mispell-page-text" type="checkbox" />
                        <span>Apply to page text</span>
                     </label>
                     <label class="check">
                        <input id="mispell-inputs" type="checkbox" />
                        <span>Apply to inputs</span>
                     </label>
                     <label class="field">
                        <span class="label-row"><span>Input mode</span></span>
                        <select id="mispell-input-mode">
                           <option value="enter">On Enter</option>
                           <option value="live">Live Typing</option>
                           <option value="blur">On Blur</option>
                        </select>
                     </label>
                     <label class="field">
                        <span class="label-row"><span>Allowlist</span></span>
                        <textarea id="mispell-allowlist" spellcheck="false" placeholder="example.com"></textarea>
                        <p class="hint">Empty allowlist means every hostname is allowed unless blocked.</p>
                     </label>
                     <label class="field">
                        <span class="label-row"><span>Blocklist</span></span>
                        <textarea id="mispell-blocklist" spellcheck="false" placeholder="example.com"></textarea>
                     </label>
                     <p class="status" id="mispell-site-status"></p>
                     <div class="actions">
                        <button class="action" id="mispell-pause-site" type="button">Pause site</button>
                        <button class="action" id="mispell-enable-site" type="button">Enable site</button>
                     </div>
                  </div>
               </details>
            </div>
         </section>
         <button class="bubble" type="button" aria-label="Open Mispell settings">IQ</button>
      </div>
   `

   document.documentElement.appendChild(host)
   userscript_ui = {
      host,
      root,
      wrap: root.querySelector('.wrap'),
      bubble: root.querySelector('.bubble'),
      close: root.querySelector('.close'),
      iq: root.querySelector('#mispell-iq'),
      iqOutput: root.querySelector('#mispell-iq-output'),
      pageText: root.querySelector('#mispell-page-text'),
      inputs: root.querySelector('#mispell-inputs'),
      inputMode: root.querySelector('#mispell-input-mode'),
      allowlist: root.querySelector('#mispell-allowlist'),
      blocklist: root.querySelector('#mispell-blocklist'),
      status: root.querySelector('#mispell-site-status'),
      pauseSite: root.querySelector('#mispell-pause-site'),
      enableSite: root.querySelector('#mispell-enable-site'),
   }

   userscript_ui.bubble.addEventListener('click', () => setPanelOpen(userscript_ui.wrap.dataset.open !== 'true'))
   userscript_ui.close.addEventListener('click', () => setPanelOpen(false))
   userscript_ui.iq.addEventListener('input', () => updateSettings({ iq: userscript_ui.iq.value }, { scan: true }))
   userscript_ui.pageText.addEventListener('change', () => updateSettings({ applyPageText: userscript_ui.pageText.checked }, { scan: true }))
   userscript_ui.inputs.addEventListener('change', () => updateSettings({ applyInputs: userscript_ui.inputs.checked }))
   userscript_ui.inputMode.addEventListener('change', () => updateSettings({ inputMode: userscript_ui.inputMode.value }))
   userscript_ui.allowlist.addEventListener('input', () => updateSettings({ allowlist: userscript_ui.allowlist.value }, { scan: true }))
   userscript_ui.blocklist.addEventListener('input', () => updateSettings({ blocklist: userscript_ui.blocklist.value }, { scan: true }))
   userscript_ui.pauseSite.addEventListener('click', pauseCurrentSite)
   userscript_ui.enableSite.addEventListener('click', enableCurrentSite)
   updateUiState()
}

function setPanelOpen(open) {
   if (!userscript_ui) return
   userscript_ui.wrap.dataset.open = open ? 'true' : 'false'
}

function updateUiState() {
   if (!userscript_ui) return

   userscript_ui.iq.value = String(settings.iq)
   userscript_ui.iqOutput.value = String(settings.iq)
   userscript_ui.pageText.checked = settings.applyPageText
   userscript_ui.inputs.checked = settings.applyInputs
   userscript_ui.inputMode.value = settings.inputMode
   if (userscript_ui.allowlist.value !== settings.allowlist) userscript_ui.allowlist.value = settings.allowlist
   if (userscript_ui.blocklist.value !== settings.blocklist) userscript_ui.blocklist.value = settings.blocklist

   const hostname = getHostname()
   userscript_ui.status.textContent = hostname
      ? `${hostname}: ${isSiteEnabled() ? 'enabled' : 'paused by filter'}`
      : 'This page has no hostname.'
}

function pauseCurrentSite() {
   const hostname = getHostname()
   if (!hostname) return
   updateSettings({ blocklist: addHost(settings.blocklist, hostname) }, { scan: true })
}

function enableCurrentSite() {
   const hostname = getHostname()
   if (!hostname) return

   let allowlist = settings.allowlist
   if (parseHostList(allowlist).length > 0 && !matchesHostList(allowlist, hostname)) {
      allowlist = addHost(allowlist, hostname)
   }

   updateSettings({
      allowlist,
      blocklist: removeHost(settings.blocklist, hostname),
   }, { scan: true })
}

function applyRuntimeSettings(options = {}) {
   if (!settings.applyInputs) clearInputTimers()

   if (!shouldApplyPageText()) {
      clearTextQueue()
      restorePageText()
      return
   }

   if (options.scan) queuePageScan()
}

function startPageObserver() {
   const root = document.documentElement || document.body
   if (!root || observer) return

   observer = new MutationObserver(handleMutations)
   observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
   })
}

function handleMutations(mutations) {
   let shouldScan = false

   for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
         const textNode = mutation.target
         if (selfMutatedTextNodes.has(textNode)) {
            selfMutatedTextNodes.delete(textNode)
            continue
         }
         if (originalText.has(textNode)) {
            originalText.set(textNode, textNode.nodeValue || '')
         }
         if (shouldApplyPageText()) queueTextNode(textNode)
         continue
      }

      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
         shouldScan = true
      }
   }

   if (shouldScan && shouldApplyPageText()) {
      for (const mutation of mutations) {
         for (const addedNode of mutation.addedNodes) {
            scanRoot(addedNode)
         }
      }
   }
}

function shouldApplyPageText() {
   return settings.applyPageText && isSiteEnabled() && Boolean(document.body)
}

function queuePageScan() {
   if (!shouldApplyPageText() || scanQueued) return
   scanQueued = true
   setTimeout(() => {
      scanQueued = false
      if (shouldApplyPageText()) scanRoot(document.body)
   }, 40)
}

function scanRoot(root) {
   if (!root || !shouldApplyPageText()) return

   if (root.nodeType === Node.TEXT_NODE) {
      queueTextNode(root)
      return
   }

   if (root.nodeType !== Node.ELEMENT_NODE || shouldSkipElement(root)) return

   const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
   let textNode = walker.nextNode()
   while (textNode) {
      queueTextNode(textNode)
      textNode = walker.nextNode()
   }
}

function queueTextNode(textNode) {
   if (!textNode || pendingTextNodeSet.has(textNode)) return
   pendingTextNodeSet.add(textNode)
   pendingTextNodes.push(textNode)
   scheduleTextQueue()
}

function scheduleTextQueue() {
   if (textQueueTimer) return

   if (typeof window.requestIdleCallback === 'function') {
      textQueueTimer = window.requestIdleCallback(drainTextQueue, { timeout: 700 })
   } else {
      textQueueTimer = setTimeout(() => drainTextQueue({ timeRemaining: () => 8 }), 32)
   }
}

function drainTextQueue(deadline) {
   textQueueTimer = 0

   if (!shouldApplyPageText()) {
      clearTextQueue()
      return
   }

   const startedAt = Date.now()
   while (pendingTextNodes.length > 0) {
      const textNode = pendingTextNodes.shift()
      pendingTextNodeSet.delete(textNode)
      transformTextNode(textNode)

      const outOfIdleTime = typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() <= 2
      if (outOfIdleTime || Date.now() - startedAt > 20) break
   }

   pruneTrackedTextNodes()
   if (pendingTextNodes.length > 0) scheduleTextQueue()
}

function clearTextQueue() {
   pendingTextNodes.length = 0
   pendingTextNodeSet.clear()
   if (textQueueTimer) {
      if (typeof window.cancelIdleCallback === 'function') {
         window.cancelIdleCallback(textQueueTimer)
      } else {
         clearTimeout(textQueueTimer)
      }
      textQueueTimer = 0
   }
}

function transformTextNode(textNode) {
   if (!textNode || textNode.nodeType !== Node.TEXT_NODE || !textNode.isConnected) return
   if (!shouldApplyPageText()) return

   const parent = textNode.parentElement
   if (!parent || shouldSkipElement(parent) || !isVisibleTextNode(textNode)) return

   const currentText = textNode.nodeValue || ''
   if (!currentText.trim() && !originalText.has(textNode)) return
   if (!originalText.has(textNode)) originalText.set(textNode, currentText)

   const sourceText = originalText.get(textNode)
   const nextText = transformText(sourceText)
   trackedTextNodes.add(textNode)

   if (textNode.nodeValue !== nextText) {
      selfMutatedTextNodes.add(textNode)
      textNode.nodeValue = nextText
   }
}

function restorePageText() {
   for (const textNode of Array.from(trackedTextNodes)) {
      if (!textNode.isConnected) {
         trackedTextNodes.delete(textNode)
         continue
      }

      const sourceText = originalText.get(textNode)
      if (typeof sourceText === 'string' && textNode.nodeValue !== sourceText) {
         selfMutatedTextNodes.add(textNode)
         textNode.nodeValue = sourceText
      }
   }
}

function pruneTrackedTextNodes() {
   for (const textNode of Array.from(trackedTextNodes)) {
      if (!textNode.isConnected) trackedTextNodes.delete(textNode)
   }
}

function shouldSkipElement(element) {
   for (let current = element; current && current.nodeType === Node.ELEMENT_NODE; current = current.parentElement) {
      if (current.hasAttribute(UI_ATTR) || current.closest(`[${UI_ATTR}]`)) return true
      if (current.isContentEditable) return true
      if (current.hidden || current.getAttribute('aria-hidden') === 'true') return true
      if (SKIP_TAGS.has(current.localName)) return true
   }
   return false
}

function isVisibleTextNode(textNode) {
   if (!textNode.nodeValue || !textNode.nodeValue.trim()) return false

   const parent = textNode.parentElement
   if (!parent || !document.body || !document.body.contains(parent)) return false

   for (let current = parent; current && current.nodeType === Node.ELEMENT_NODE; current = current.parentElement) {
      const style = window.getComputedStyle(current)
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || style.opacity === '0') {
         return false
      }
   }

   const range = document.createRange()
   let visible = false
   try {
      range.selectNodeContents(textNode)
      visible = range.getClientRects().length > 0
   } catch (error) {
      visible = false
   } finally {
      range.detach()
   }
   return visible
}

function bindInputHandlers() {
   document.addEventListener('compositionstart', (event) => {
      const editor = getEditableTarget(event.target)
      if (editor) composingEditors.add(editor)
   }, true)

   document.addEventListener('compositionend', (event) => {
      const editor = getEditableTarget(event.target)
      if (!editor) return
      composingEditors.delete(editor)
      if (settings.inputMode === 'live') scheduleInputTransform(editor)
   }, true)

   document.addEventListener('input', (event) => {
      const editor = getEditableTarget(event.target)
      if (!editor || selfEditingInputs.has(editor) || settings.inputMode !== 'live') return
      scheduleInputTransform(editor)
   }, true)

   document.addEventListener('keydown', (event) => {
      if (settings.inputMode !== 'enter' || event.key !== 'Enter' || event.shiftKey || event.isComposing) return
      const editor = getEditableTarget(event.target)
      if (editor) transformEditable(editor)
   }, true)

   document.addEventListener('blur', (event) => {
      if (settings.inputMode !== 'blur') return
      const editor = getEditableTarget(event.target)
      if (editor) transformEditable(editor)
   }, true)
}

function clearInputTimers() {
   // WeakMap timers cannot be enumerated, so pending callbacks check settings again before work.
}

function scheduleInputTransform(editor) {
   if (!shouldApplyInputs() || composingEditors.has(editor)) return

   const previousTimer = inputTimers.get(editor)
   if (previousTimer) clearTimeout(previousTimer)

   inputTimers.set(editor, setTimeout(() => {
      inputTimers.delete(editor)
      transformEditable(editor)
   }, 360))
}

function shouldApplyInputs() {
   return settings.applyInputs && isSiteEnabled()
}

function transformEditable(editor) {
   if (!editor || !shouldApplyInputs() || composingEditors.has(editor) || selfEditingInputs.has(editor)) return

   if (isInputLike(editor)) {
      transformInputElement(editor)
   } else {
      transformContentEditable(editor)
   }
}

function transformInputElement(input) {
   const sourceText = input.value || ''
   const nextText = transformText(sourceText)
   if (nextText === sourceText) return

   const oldLength = sourceText.length
   const selectionStart = input.selectionStart
   const selectionEnd = input.selectionEnd
   const selectionDirection = input.selectionDirection || 'none'

   markSelfEditing(input, () => {
      setNativeValue(input, nextText)
      restoreInputSelection(input, selectionStart, selectionEnd, selectionDirection, oldLength, nextText.length)
      dispatchEditableInput(input)
   })
}

function transformContentEditable(editor) {
   const sourceText = editor.textContent || ''
   const nextText = transformText(sourceText)
   if (nextText === sourceText) return

   const savedSelection = saveSelection(editor)
   markSelfEditing(editor, () => {
      replaceContentEditableText(editor, nextText)
      restoreContentEditableSelection(editor, savedSelection, sourceText.length, nextText.length)
      dispatchEditableInput(editor)
   })
}

function markSelfEditing(editor, callback) {
   selfEditingInputs.add(editor)
   try {
      callback()
   } finally {
      setTimeout(() => selfEditingInputs.delete(editor), 0)
   }
}

function setNativeValue(input, value) {
   const prototype = Object.getPrototypeOf(input)
   const descriptor = prototype ? Object.getOwnPropertyDescriptor(prototype, 'value') : null
   if (descriptor && typeof descriptor.set === 'function') {
      descriptor.set.call(input, value)
   } else {
      input.value = value
   }
}

function restoreInputSelection(input, start, end, direction, oldLength, newLength) {
   if (typeof start !== 'number' || typeof end !== 'number' || typeof input.setSelectionRange !== 'function') return

   const nextStart = adjustOffset(start, oldLength, newLength)
   const nextEnd = adjustOffset(end, oldLength, newLength)
   try {
      input.setSelectionRange(nextStart, nextEnd, direction)
   } catch (error) {
      // Some input types expose selectionStart but still reject setSelectionRange.
   }
}

function replaceContentEditableText(editor, text) {
   const selection = window.getSelection()
   const range = document.createRange()
   let inserted = false

   try {
      range.selectNodeContents(editor)
      selection.removeAllRanges()
      selection.addRange(range)
      inserted = Boolean(document.execCommand && document.execCommand('insertText', false, text))
   } catch (error) {
      inserted = false
   }

   if (!inserted) {
      editor.textContent = text
   }
}

function saveSelection(root) {
   const selection = window.getSelection()
   if (!selection || selection.rangeCount === 0 || !root.contains(selection.anchorNode)) return null

   return {
      start: getSelectionOffset(root, selection.anchorNode, selection.anchorOffset),
      end: getSelectionOffset(root, selection.focusNode, selection.focusOffset),
   }
}

function getSelectionOffset(root, node, offset) {
   const range = document.createRange()
   try {
      range.selectNodeContents(root)
      range.setEnd(node, offset)
      return range.toString().length
   } catch (error) {
      return 0
   } finally {
      range.detach()
   }
}

function restoreContentEditableSelection(root, savedSelection, oldLength, newLength) {
   if (!savedSelection) return

   const start = adjustOffset(savedSelection.start, oldLength, newLength)
   const end = adjustOffset(savedSelection.end, oldLength, newLength)
   const startPosition = findTextPosition(root, start)
   const endPosition = findTextPosition(root, end)
   if (!startPosition || !endPosition) return

   const range = document.createRange()
   const selection = window.getSelection()
   try {
      range.setStart(startPosition.node, startPosition.offset)
      range.setEnd(endPosition.node, endPosition.offset)
      selection.removeAllRanges()
      selection.addRange(range)
   } catch (error) {
      // Selection restoration is best-effort for complex editors.
   }
}

function findTextPosition(root, offset) {
   const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
   let textNode = walker.nextNode()
   let remaining = offset
   let lastTextNode = null

   while (textNode) {
      const length = textNode.nodeValue.length
      if (remaining <= length) return { node: textNode, offset: remaining }
      remaining -= length
      lastTextNode = textNode
      textNode = walker.nextNode()
   }

   if (lastTextNode) return { node: lastTextNode, offset: lastTextNode.nodeValue.length }
   return { node: root, offset: root.childNodes.length }
}

function adjustOffset(offset, oldLength, newLength) {
   if (offset >= oldLength) return newLength
   return clamp(offset, 0, newLength)
}

function dispatchEditableInput(editor) {
   let event
   if (typeof InputEvent === 'function') {
      event = new InputEvent('input', {
         bubbles: true,
         inputType: 'insertReplacementText',
         data: null,
      })
   } else {
      event = new Event('input', { bubbles: true })
   }
   editor.dispatchEvent(event)
}

function getEditableTarget(target) {
   const element = targetToElement(target)
   if (!element) return null

   if (isInputLike(element)) return element

   const editable = element.closest('[contenteditable="true"], [contenteditable="plaintext-only"], [role="textbox"][contenteditable]')
   if (editable && editable.isContentEditable) return editable

   return null
}

function targetToElement(target) {
   if (!target) return null
   if (target.nodeType === Node.ELEMENT_NODE) return target
   if (target.nodeType === Node.TEXT_NODE) return target.parentElement
   return null
}

function isInputLike(element) {
   if (!element || element.nodeType !== Node.ELEMENT_NODE) return false
   const tagName = element.localName
   if (tagName === 'textarea') return true
   if (tagName !== 'input') return false

   const type = (element.getAttribute('type') || 'text').toLowerCase()
   return TEXT_INPUT_TYPES.has(type)
}

function isSiteEnabled() {
   const hostname = getHostname()
   if (!hostname) return true

   const allowlist = parseHostList(settings.allowlist)
   if (allowlist.length > 0 && !matchesHostList(allowlist, hostname)) return false
   if (matchesHostList(settings.blocklist, hostname)) return false
   return true
}

function getHostname() {
   return (window.location.hostname || '').toLowerCase()
}

function parseHostList(value) {
   return String(value || '')
      .split(/[\s,]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
}

function matchesHostList(value, hostname) {
   const list = Array.isArray(value) ? value : parseHostList(value)
   return list.some((pattern) => matchesHostPattern(hostname, pattern))
}

function matchesHostPattern(hostname, pattern) {
   if (!pattern) return false
   if (pattern === '*') return true

   if (pattern.startsWith('*.')) {
      const base = pattern.slice(2)
      return hostname === base || hostname.endsWith(`.${base}`)
   }

   if (pattern.startsWith('.')) {
      const base = pattern.slice(1)
      return hostname === base || hostname.endsWith(`.${base}`)
   }

   if (pattern.includes('*')) {
      const escaped = pattern
         .split('*')
         .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, '\\$&'))
         .join('.*')
      return new RegExp(`^${escaped}$`, 'i').test(hostname)
   }

   return hostname === pattern || hostname.endsWith(`.${pattern}`)
}

function addHost(value, hostname) {
   const list = parseHostList(value)
   if (!matchesHostList(list, hostname)) list.push(hostname)
   return list.join('\n')
}

function removeHost(value, hostname) {
   return parseHostList(value)
      .filter((pattern) => !matchesHostPattern(hostname, pattern))
      .join('\n')
}

})();

/******/ })()
;