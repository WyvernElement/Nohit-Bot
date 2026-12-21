const fs = require("fs");
const path = require("path");
const { User } = require("../objects/User");
const { Judge } = require("../objects/Judge");
const { initializeData, initializeGuildFolders } = require("./folder_util");
const { writeJsonAtomic, recoverJsonFile } = require("./json_file");

class JsonUserDataAccess{

    constructor(
        dataFolderPath = path.join(__dirname, "../Data"),
        userJsonPath = "/Backup/UserData.json",
        judgeJsonPath = "/Backup/JudgesData.json"
    ){
        initializeData();
        this.dataFolderPath = dataFolderPath;
        this.userJsonPath = userJsonPath;
        this.judgeJsonPath = judgeJsonPath;
        this.users = this.importUsers();
        this.judges = this.importJudges();
    }

    ensureGuild(guildId){
        if (!guildId){
            return;
        }
        initializeGuildFolders(guildId);
        if (!this.users.has(guildId)){
            this.users.set(guildId, new Map());
        }
        if (!this.judges.has(guildId)){
            this.judges.set(guildId, new Map());
        }
    }

    getSubfolders(){
        return fs.readdirSync(this.dataFolderPath, {withFileTypes: true})
        .filter(dir => dir.isDirectory())
        .map(dir => dir.name);
    }

    userPath(id){
        return path.join(this.dataFolderPath, id, this.userJsonPath)
    }

    judgePath(id){
        return path.join(this.dataFolderPath, id, this.judgeJsonPath)
    }
    
    importUsers() {
        const usersMap = new Map();
        for(const id of this.getSubfolders()){
            recoverJsonFile(this.userPath(id));
            if (fs.existsSync(this.userPath(id))) {
                const rawJson = fs.readFileSync(this.userPath(id), "utf-8");
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const userMap = new Map();
                if ([...Object.values(parsedJson)].length > 0){
                    for (const item of parsedJson) {
                        userMap.set(item.ID, rehydrateUser(item));
                    }
                }
                usersMap.set(id, userMap);
            }
            else{
                usersMap.set(id, new Map())
            }
        }
        return usersMap;
    }

    importJudges() {
        const judgesMap = new Map();
        for (const id of this.getSubfolders()){
            recoverJsonFile(this.judgePath(id));
            if (fs.existsSync(this.judgePath(id))) {
                const rawJson = fs.readFileSync(this.judgePath(id), "utf-8")
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const judgeMap = new Map();
                for (const item of parsedJson) {
                    judgeMap.set(item.JudgeID, Object.assign(new Judge(), item));
                }
                judgesMap.set(id, judgeMap);
            }
            else{
                judgesMap.set(id, new Map())
            }
        }
        return judgesMap;
    }

    getUser(guildId, id){
        this.ensureGuild(guildId);
        this.users.get(guildId).delete(undefined);
        if (!this.users.get(guildId).has(id)) {
            this.users.get(guildId).set(id, new User(id));
        }
        return this.users.get(guildId).get(id);
    }

    checkUser(guildId, id){
        this.ensureGuild(guildId);
        return this.users.get(guildId).has(id);
    }

    getJudge(guildId, id){
        this.ensureGuild(guildId);
        return this.judges.get(guildId).get(id);
    }

    getJudges(guildId){
        this.ensureGuild(guildId);
        return this.judges.get(guildId).values().toArray();
    }

    async saveUsers(guildId){
        const items = Array.from(this.users.get(guildId).values()).map(serializeUser);
        writeJsonAtomic(this.userPath(guildId), JSON.stringify(items, null, 2));
    }

    async saveJudges(guildId){
        const items = Array.from(this.judges.get(guildId).values());
        writeJsonAtomic(this.judgePath(guildId), JSON.stringify(items, null, 2));
    }

    async updateUser(guildId, id, user){
        this.users.get(guildId).set(id, user);
        await this.saveUsers(guildId);
    }

    async addJudge(guildId, id, alias, emoji, quote){
        const judge = new Judge(id, alias, emoji, quote)
        this.judges.get(guildId).set(id, judge);
        await this.saveJudges(guildId);
    }

    async removeJudge(guildId, id){
        const judge = this.judges.get(guildId).get(id);
        this.judges.get(guildId).delete(id);
        await this.saveJudges(guildId);
        return judge;
    }

    async setJudgeAliases(guildId, id, aliases){
        const judge = this.judges.get(guildId).get(id);
        judge.Aliases = aliases;
        this.judges.get(guildId).set(id, judge);
        await this.saveJudges(guildId);
    }

    async addUser(guild, id, user){
        this.users.get(guild).set(id, user);
        await this.saveUsers(guild);
    }

    async removeUser(guild, id){
        return this.users.get(guild).delete(id);
    }


}

function rehydrateUser(item){
    const user = Object.assign(new User(), item);
    user.OwnedNohits = item.OwnedNohits instanceof Map ? item.OwnedNohits : new Map(Object.entries(item.OwnedNohits ?? {}));
    user.ResponseTable = item.ResponseTable instanceof Map ? item.ResponseTable : new Map(Object.entries(item.ResponseTable ?? {}));
    user.roles = Array.isArray(item.roles) ? [...item.roles] : [];
    user.nohitTitles = Array.isArray(item.nohitTitles) ? [...item.nohitTitles] : [];
    user.archiveBlacklist = item.archiveBlacklist instanceof Map ? item.archiveBlacklist : new Map(Object.entries(item.archiveBlacklist ?? {}));
    return user;
}

function serializeUser(user){
    return {
        ID: user.ID,
        OwnedNohits: user.OwnedNohits instanceof Map ? Object.fromEntries(user.OwnedNohits) : (user.OwnedNohits ?? {}),
        Language: user.Language,
        ResponseTable: user.ResponseTable instanceof Map ? Object.fromEntries(user.ResponseTable) : (user.ResponseTable ?? {}),
        recentGuildId: user.recentGuildId,
        roles: Array.isArray(user.roles) ? user.roles : [],
        featuredNohit: user.featuredNohit,
        selectedTitle: user.selectedTitle,
        nohitTitles: user.nohitTitles,
        nohitStatus: user.nohitStatus,
        favoriteBoss: user.favoriteBoss,
        archiveOptOut: user.archiveOptOut,
        archiveBlacklist: user.archiveBlacklist instanceof Map ? Object.fromEntries(user.archiveBlacklist) : (user.archiveBlacklist ?? {})
    };
}

module.exports = JsonUserDataAccess;