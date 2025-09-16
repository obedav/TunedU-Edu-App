const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: './index.web.js',
  mode: 'development',
  module: {
    rules: [
      {
        test: /\.(js|jsx|ts|tsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            configFile: './babel.config.js',
            caller: { target: 'web' }
          }
        }
      },
      {
        test: /\.(js|jsx|ts|tsx)$/,
        include: [
          /node_modules\/@react-navigation/,
          /node_modules\/@react-native-masked-view/,
          /node_modules\/react-native(?!.*node_modules)/
        ],
        use: {
          loader: 'babel-loader',
          options: {
            configFile: './babel.config.js',
            caller: { target: 'web' },
            plugins: [
              ['@babel/plugin-transform-flow-strip-types'],
              ['@babel/plugin-transform-class-properties', { loose: true }],
              ['@babel/plugin-transform-private-methods', { loose: true }],
              ['@babel/plugin-transform-private-property-in-object', { loose: true }]
            ]
          }
        }
      },
      {
        test: /\.(png|jpe?g|gif|svg)$/,
        type: 'asset/resource'
      }
    ]
  },
  resolve: {
    extensions: ['.web.js', '.js', '.web.ts', '.ts', '.web.tsx', '.tsx', '.json'],
    fullySpecified: false,
    alias: {
      'react-native$': 'react-native-web',
      'react-native/Libraries/Image/AssetRegistry': 'react-native-web/dist/modules/AssetRegistry',
      'react-native/Libraries/Image/AssetUtils': 'react-native-web/dist/modules/AssetUtils',
      'react-native/Libraries/Core/Timers/JSTimers': 'react-native-web/dist/modules/setImmediate',
      './App$': './App.web.tsx'
    }
  },
  devServer: {
    static: {
      directory: path.join(__dirname, 'public'),
    },
    compress: true,
    port: 3000,
    historyApiFallback: true
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './public/index.html',
      inject: 'body'
    })
  ],
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
    publicPath: '/'
  }
};