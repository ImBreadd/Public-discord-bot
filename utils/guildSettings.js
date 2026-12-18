const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'guildSettings.json');

function load() {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return {};
    }
}

function save(data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

module.exports = {
    get(guildId) {
        return load()[guildId] ?? {};
    },
    set(guildId, values) {
        const data = load();
        data[guildId] = { ...(data[guildId] ?? {}), ...values };
        save(data);
    },
};