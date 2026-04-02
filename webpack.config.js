const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

function transformManifest(content) {
    const manifest = JSON.parse(content.toString());

    manifest.content_scripts = manifest.content_scripts.map((entry) => {
        const firstMatch = Array.isArray(entry.matches) ? entry.matches[0] : '';
        const bundlePath = /store\.steampowered\.com/i.test(firstMatch)
            ? 'content/steam-content.js'
            : 'content/steamdb-content.js';

        return {
            ...entry,
            js: [bundlePath]
        };
    });

    return JSON.stringify(manifest, null, 2);
}

function transformHtml(bundleName) {
    return function replaceScripts(content) {
        return content
            .toString()
            .replace(/\s*<script src="shared\/constants\.js"><\/script>[\s\S]*?<script src="(?:popup|options)\.js"><\/script>/, `\n    <script src="${bundleName}"></script>`);
    };
}

module.exports = {
    target: 'web',
    devtool: false,
    entry: {
        background: [
            './background.js'
        ],
        popup: [
            './shared/constants.js',
            './shared/currency.js',
            './shared/format.js',
            './shared/settings.js',
            './shared/i18n.js',
            './shared/site.js',
            './shared/settings-page.js',
            './popup.js'
        ],
        options: [
            './shared/constants.js',
            './shared/currency.js',
            './shared/format.js',
            './shared/settings.js',
            './shared/i18n.js',
            './shared/site.js',
            './shared/settings-page.js',
            './options.js'
        ],
        'content/steam-content': [
            './shared/constants.js',
            './shared/currency.js',
            './shared/format.js',
            './shared/settings.js',
            './shared/i18n.js',
            './shared/dom-observer.js',
            './shared/site.js',
            './content/steam-content.js'
        ],
        'content/steamdb-content': [
            './shared/constants.js',
            './shared/currency.js',
            './shared/format.js',
            './shared/settings.js',
            './shared/i18n.js',
            './shared/dom-observer.js',
            './shared/site.js',
            './content/steamdb-content.js'
        ]
    },
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: '[name].js',
        clean: true
    },
    optimization: {
        runtimeChunk: false,
        splitChunks: false
    },
    plugins: [
        new CopyPlugin({
            patterns: [
                {
                    from: 'manifest.json',
                    to: 'manifest.json',
                    transform(content) {
                        return transformManifest(content);
                    }
                },
                {
                    from: 'popup.html',
                    to: 'popup.html',
                    transform(content) {
                        return transformHtml('popup.js')(content);
                    }
                },
                {
                    from: 'options.html',
                    to: 'options.html',
                    transform(content) {
                        return transformHtml('options.js')(content);
                    }
                },
                {
                    from: 'styles',
                    to: 'styles'
                },
                {
                    from: 'icon16.png',
                    to: 'icon16.png'
                },
                {
                    from: 'icon32.png',
                    to: 'icon32.png'
                },
                {
                    from: 'icon48.png',
                    to: 'icon48.png'
                },
                {
                    from: 'icon128.png',
                    to: 'icon128.png'
                }
            ]
        })
    ]
};