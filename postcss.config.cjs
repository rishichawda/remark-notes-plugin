module.exports = {
    plugins: [
      require('autoprefixer'),
      require('cssnano')({
        // postcss-calc cannot parse calc() inside relative colors (gradient look) and warns on every build.
        preset: ['default', { calc: false }],
      }),
    ],
  };
  