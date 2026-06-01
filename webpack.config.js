const path = require('path');
const webpack = require('webpack');
const packageJson = require('./package.json');

const userscriptBanner = `// ==UserScript==
// @name         Mispell Anywhere
// @namespace    https://github.com/Gardamuse/mispell
// @version      ${packageJson.version}
// @description  Apply mispell bimbofication to page text and inputs on any site.
// @match        *://*/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
`;

const serverConfig = {
   entry: './src/main.js',
   output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'mispell.node.js',
      hashFunction: 'sha256',
      library: {
         name: 'mispell',
         type: 'commonjs2',
      },
   },
   performance: {
      maxEntrypointSize: 500000,
      maxAssetSize: 500000
   },
   mode: 'development',
   devtool: 'cheap-source-map',
   module: {
   }
};

const clientConfig = {
   entry: './src/main.js',
   output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'mispell.js',
      hashFunction: 'sha256',
      library: {
         name: 'mispell',
         type: 'var',
      },
   },
   performance: {
      maxEntrypointSize: 500000,
      maxAssetSize: 500000
   },
   mode: 'production',
   module: {
   }
};

const userscriptConfig = {
   entry: './src/userscript.js',
   output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'mispell.user.js',
      hashFunction: 'sha256',
   },
   performance: {
      maxEntrypointSize: 4000000,
      maxAssetSize: 4000000
   },
   mode: 'production',
   devtool: false,
   optimization: {
      minimize: false,
   },
   plugins: [
      new webpack.BannerPlugin({
         banner: userscriptBanner,
         raw: true,
         entryOnly: true,
      }),
   ],
   module: {
   }
};

module.exports = [serverConfig, clientConfig, userscriptConfig]
