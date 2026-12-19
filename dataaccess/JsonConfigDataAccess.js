const fs = require("fs");
const path = require("path");
const {ServerConfig} = require("../objects/ServerConfig");
const { writeJsonAtomic, recoverJsonFile } = require("./json_file");

class JsonConfigDataAccess {

    constructor(
        dataFolderPath = path.join(__dirname, "../Data"),
        configFilePath =  "/config.json"
    ) {
        this.dataFolderPath = dataFolderPath;
        this.configFilePath = configFilePath;
        this.config = this.importConfig();
    }

    configPath(){
        return path.join(this.dataFolderPath, this.configFilePath);
    }

    configuredGuilds(){
        return this.config.keys();
    }

    importConfig(){
        const configsMap = new Map();
        recoverJsonFile(this.configPath());
        if (fs.existsSync(this.configPath())) {
            const rawJson = fs.readFileSync(this.configPath(), "utf-8");
            const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
            for (const item of parsedJson){
                const config = Object.assign(new ServerConfig(), item);
                config.reviewChannels = parser(config.reviewChannels); // fuck this fuck this fuck this
                config.assignableRoles = parser(config.assignableRoles);
                config.profileTitles = parser(config.profileTitles);
                configsMap.set(item.guildId, config);
            }
        }
        return configsMap;
    }

    async getConfig(guildId){
        return this.config.get(guildId);
    }

    async getConfigs(){
        return this.config.entries();
    }

    async hasConfig(guildId){
        return this.config.has(guildId);
    }

    async setConfig(guildId, newConfig){
        this.config.set(guildId, newConfig);
        await this.saveConfig();
    }

    async saveConfig(){
        const items = Array.from(this.config.values());
        writeJsonAtomic(this.configPath(), JSON.stringify(items, replacer, 2));
    }
}

function replacer(key, value) {
    if (value instanceof Map) {
        return {
            dataType: 'Map',
            value: [...value]
        };
    }
    return value;
}
function parser(value) {
    if (value?.dataType === 'Map') {
        return new Map(value.value);
    }
    if (value instanceof Map) {
        return value;
    }
    return new Map();
}

module.exports = JsonConfigDataAccess;