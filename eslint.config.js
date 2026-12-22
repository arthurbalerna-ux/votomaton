const expo = require("eslint-config-expo/flat");
module.exports = [...expo, { rules: { "react/no-unescaped-entities": "off" } }];
