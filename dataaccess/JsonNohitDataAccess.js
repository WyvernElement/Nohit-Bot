const fs = require("fs");
const path = require("path");
const { Nohit } = require("../objects/Nohit");
const { Journey } = require ("../objects/Journey");
const { Difficulty } = require ("../objects/Difficulty");
const { Boss } = require("../objects/Boss");
const { initializeData, initializeGuildFolders } = require("./folder_util");
const { writeJsonAtomic, recoverJsonFile } = require("./json_file");
class JsonNohitDataAccess {

    constructor(
        dataFolderPath = path.join(__dirname, "../Data"),
        nohitsJsonPath = "/Backup/NohitsData.json",
        journeysJsonPath = "/Backup/JourneysData.json",
        difficultiesJsonPath = "/Backup/DifficultiesData.json",
        aliasesJsonPath = "/Backup/AliasesData.json",
        rrJsonPath = "/Backup/NohitsToReview.json",
        completeJsonPath = "/Backup/CompleteJourneys.json",
        dqsJsonPath = "/Backup/DQArchive.json"
    ) {
        initializeData();
        this.dataFolderPath = dataFolderPath;
        this.nohitsJsonPath = nohitsJsonPath;
        this.journeysJsonPath = journeysJsonPath;
        this.difficultiesJsonPath = difficultiesJsonPath;
        this.aliasesJsonPath = aliasesJsonPath;
        this.rrJsonPath = rrJsonPath;
        this.completeJsonPath = completeJsonPath;
        this.dqsJsonPath = dqsJsonPath;
        this.totalNohits = new Map();
        this.totalJourneys = new Map();
        this.nohits = this.importNohits();
        this.journeys = this.importJourneys();
        this.difficulties = this.importDifficulties();
        this.aliases = this.importMap(this.aliasPath, "alias", "boss");
        this.rrNohits = this.importMap(this.rrPath, "id", "message");
        this.completedJourneys = this.importArray(this.completePath);
        this.dqs = this.importArray(this.dqsPath);
    }

    getSubfolders(){
        return fs.readdirSync(this.dataFolderPath, {withFileTypes: true})
        .filter(dir => dir.isDirectory())
        .map(dir => dir.name);
    }

    ensureGuild(guildId){
        if (!guildId){
            return;
        }
        initializeGuildFolders(guildId);
        if (!this.nohits.has(guildId)){
            this.nohits.set(guildId, new Map());
        }
        if (!this.journeys.has(guildId)){
            this.journeys.set(guildId, new Map());
        }
        if (!this.difficulties.has(guildId)){
            this.difficulties.set(guildId, new Map());
        }
        if (!this.aliases.has(guildId)){
            this.aliases.set(guildId, new Map());
        }
        if (!this.rrNohits.has(guildId)){
            this.rrNohits.set(guildId, new Map());
        }
        if (!this.completedJourneys.has(guildId)){
            this.completedJourneys.set(guildId, []);
        }
        if (!this.dqs.has(guildId)){
            this.dqs.set(guildId, []);
        }
        if (!this.totalNohits.has(guildId)){
            this.totalNohits.set(guildId, this.nohits.get(guildId).size);
        }
        if (!this.totalJourneys.has(guildId)){
            this.totalJourneys.set(guildId, this.journeys.get(guildId).size);
        }

    }

    nohitPath(id){
        return path.join(this.dataFolderPath, id, this.nohitsJsonPath);
    }

    journeyPath(id){
        return path.join(this.dataFolderPath, id, this.journeysJsonPath);
    }

    difficultyPath(id){
        return path.join(this.dataFolderPath, id, this.difficultiesJsonPath);
    }

    aliasPath(id, item){
        return path.join(item.dataFolderPath, id, item.aliasesJsonPath);
    }

    playlistPath(id){
        return path.join(this.dataFolderPath, id, "/Backup/PlaylistsData.json");
    }

    rrPath(id, item){
        return path.join(item.dataFolderPath, id, item.rrJsonPath);
    }

    completePath(id, item){
        return path.join(item.dataFolderPath, id, item.completeJsonPath);
    }

    dqsPath(id, item){
        return path.join(item.dataFolderPath, id, item.dqsJsonPath);
    }



    importNohits() {
        const nohitsMap = new Map();
        for(const id of this.getSubfolders()){
            recoverJsonFile(this.nohitPath(id));
            if (fs.existsSync(this.nohitPath(id))) {
                const rawJson = fs.readFileSync(this.nohitPath(id), "utf-8");
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const nohitMap = new Map();
                for (const item of parsedJson){
                    const nohit = Object.assign(new Nohit(), item);
                    nohitMap.set(item.ID, nohit);
                }
                nohitsMap.set(id, nohitMap);
                this.totalNohits.set(id, nohitMap.size);
            }
            else{
                nohitsMap.set(id, new Map());
                this.totalNohits.set(id, 0);
            }
        }
        return nohitsMap;
    }

    importJourneys() {
        const journeysMap = new Map();
        for(const id of this.getSubfolders()){
            recoverJsonFile(this.journeyPath(id));
            if (fs.existsSync(this.journeyPath(id))) {
                const rawJson = fs.readFileSync(this.journeyPath(id), "utf-8");
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const journeyMap = new Map();
                for (const item of parsedJson) {
                    const journey = Object.assign(new Journey(), item);
                    journeyMap.set(item.ID, journey);
                }
                journeysMap.set(id, journeyMap);
                this.totalJourneys.set(id, journeyMap.size);
            }
            else{
                journeysMap.set(id, new Map());
                this.totalJourneys.set(id, 0);
            }
        }
        return journeysMap;
    }

    toBoss(boss){
        if (typeof boss === "string") {
            return new Boss(boss.replace(/ /g, ""), undefined, boss);
        }
        return new Boss(boss.name.toLowerCase(), boss.progressionOrder, boss.textName ?? boss.name, boss.special, boss.emoji, boss.iconUrls);
    }

    toModifierMap(modifiers){
        if(modifiers instanceof Map){
            return modifiers;
        }
        if(modifiers && typeof modifiers === "object"){
            return new Map(Object.entries(modifiers));
        }
        return new Map();
    }

    importDifficulties() {
        const difficultiesMap = new Map();
        for(const id of this.getSubfolders()){
            recoverJsonFile(this.difficultyPath(id));
            if (fs.existsSync(this.difficultyPath(id))) {
                const rawJson = fs.readFileSync(this.difficultyPath(id), "utf-8");
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const difficultyMap = new Map();
                for (const item of parsedJson) {
                    const difficulty = Object.assign(new Difficulty(), item);
                    difficulty.bosses = (item.bosses ?? []).map(boss => this.toBoss(boss));
                    difficulty.specialBosses = (item.specialBosses ?? []).map(boss => this.toBoss(boss));
                    difficulty.allowedModifiers = this.toModifierMap(difficulty.allowedModifiers);
                    difficultyMap.set(item.name, difficulty);
                }
                difficultiesMap.set(id, difficultyMap);
            }
            else{
                difficultiesMap.set(id, new Map());
            }
        }
        return difficultiesMap;
    }

    importMap(path, key, value, item){
        const sMap = new Map();
        for(const id of this.getSubfolders()){
            recoverJsonFile(path(id, this));
            if(fs.existsSync(path(id, this))){
                const rawJson = fs.readFileSync(path(id, this), "utf-8");
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const map = new Map();
                if ([...Object.values(parsedJson)].length > 0){
                    for (const item of parsedJson) {
                        map.set(item[key], item[value]);
                    }
                }
                sMap.set(id, map);
            }
            else{
                sMap.set(id, new Map());
            }
        }
        return sMap;
    }

    importArray(path){
        const map = new Map();
        for(const id of this.getSubfolders()){
            recoverJsonFile(path(id, this));
            if(fs.existsSync(path(id, this))){
                const rawJson = fs.readFileSync(path(id, this), "utf-8");
                const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
                const arr = [];
                for (const item of parsedJson) {
                    arr.push(item);
                }
                map.set(id, arr);
            }
            else{
                map.set(id, []);
            }
        }
        return map;
    }

    importIgnoredJourneys(guildId) {
        const igJpath = path.join(__dirname, "../Data", guildId, "/Backup/IgnoredJourneys.json");
        if (fs.existsSync(igJpath)) {
            const rawJson = fs.readFileSync(igJpath, "utf-8");
            const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
            const igJ = [];
            for (const item of parsedJson) {
                igJ.push(item);
            }
            return igJ;
        }
        return [];
    }

    async buildJourneysFromNohitBotv2(guildId){
        for (const [id, nohit] of this.nohits.get(guildId)){
            let journey = await this.getJourneyByData(guildId, nohit.UserID, nohit.Difficulty, true)
            if (journey === undefined) {
                journey = new Journey(this.journeys.get(guildId).size + 1, nohit.UserID, nohit.Difficulty);
            }
            const pieces = nohit.Difficulty.split("-");
            const difficulty = this.getDifficulty(guildId, pieces[pieces.length - 1].toLowerCase());
            const special = difficulty?.specialBosses.some(e => e.textName === nohit.Boss);
            journey.addNohit(nohit.ID, special);
            this.journeys.get(guildId).set(journey.ID, journey);
        }
        const playlistsJsonPath = this.playlistPath(guildId);
        if(fs.existsSync(playlistsJsonPath)){
            const rawJson = fs.readFileSync(playlistsJsonPath, "utf-8");
            const parsedJson = JSON.parse(rawJson.replace(/(:\s*)(\d{16,})(\s*[,}\]])/g, '$1"$2"$3'));
            for (const item of parsedJson) {
                const journey = await this.getJourneyByData(guildId, item.UserID, item.Difficulty);
                if (journey !== undefined){
                    journey.setPlaylist(item.Url);
                }
            }
        }
        await this.saveJourneys(guildId);
    }

    async generateID(guildId){
        const id = this.totalNohits.get(guildId) + 1;
        this.totalNohits.set(guildId, id);
        return id;
    }

    async generateJourneyID(guildId){
        const id = this.totalJourneys.get(guildId) +1;
        this.totalJourneys.set(guildId, id);
        return id;
    }

    getAliases(guildId){
        return this.aliases.get(guildId);
    }

    async addAlias(guildId, alias, boss){
        this.aliases.get(guildId).set(alias, boss);
        await this.saveAliases(guildId);
    }

    async removeAlias(guildId, alias){
        this.aliases.get(guildId).delete(alias);
        await this.saveAliases(guildId);
    }

    getBoss(guildId, alias){
        if (alias){
            return this.aliases.get(guildId).get(alias.toLowerCase());
        }
    }

    getDifficulty(guildId, name){
        return this.difficulties.get(guildId).get(name);
    }

    async addDifficulty(guildId, difficulty){
        this.difficulties.get(guildId).set(difficulty.name, difficulty);
        await this.saveDifficulties(guildId);
    }

    async deleteDifficulty(guildId, name){
        this.difficulties.get(guildId).delete(name);
        await this.saveDifficulties(guildId);
    }

    async getDifficulties(guildId){
        return this.difficulties.get(guildId);
    }

    async submitNohit(guildId, nohit){
        this.nohits.get(guildId).set(nohit.ID, nohit);
        await this.saveNohits(guildId);
    }

    async setNohit(guildId, nohit){
        this.nohits.get(guildId).set(nohit.ID, nohit);
    }

    async archiveDQ(guildId, nohit){
        this.dqs.get(guildId).push(structuredClone(nohit));
        await this.saveDQs(guildId);
    }

    async removeDQ(guildId, id){
        this.dqs.get(guildId).splice(this.dqs.get(guildId).findLastIndex(e => e.ID === id), 1);
        await this.saveDQs(guildId);
    }

    async archiveDQs(guildId){
        this.dqs.set(guildId, []);
        for (const nohit of this.nohits.get(guildId).values()){
            if (nohit.Verification === "Disqualified"){
                this.dqs.get(guildId).push(nohit);
            }
        }
        await this.saveDQs(guildId);
    }

    async deleteNohit(guildId, nohit){
        nohit.UserID = 0;
        nohit.Boss = "Deleted";
        nohit.Difficulty = "Deleted";
        nohit.Url = "Deleted";
        nohit.UserComment = "Deleted";
        nohit.Verification = "Deleted";
        nohit.JudgeComment = "Deleted";
        nohit.JudgeID = 0;
        await this.submitNohit(guildId, nohit);
    }

    async getNohit(guildId, id) {
        const numericId = Number(id);
        return this.nohits.get(guildId).get(numericId);
    }

    async getNohitByData(guildId, userId, difficulty, boss){
        let match;
        for (const nohit of this.nohits.get(guildId).values()) {
            const sameUser = String(nohit.UserID) === String(userId);
            const sameDifficulty = nohit.Difficulty === difficulty;
            const sameBoss = nohit.Boss === boss;
            if (sameUser && sameDifficulty && sameBoss) {
                if (!match || Number(nohit.ID) > Number(match.ID)) {
                    match = nohit;
                }
            }
        }
        return match;
    }

    async getDQ(guildId, id){
        const numericId = Number(id);
        return this.dqs.get(guildId).findLast(e => e.ID === numericId);
    }

    async getDQByData(guildId, difficulty, boss){
        const filtered = this.dqs.get(guildId).filter(e => e.Boss === boss && e.Difficulty === difficulty)
        const match = filtered.sort((a, b) => Date.parse(b.Timestamp) - Date.parse(a.Timestamp));
        return match[0];
    }

    async filterDQs(guildId, num, user, diff, boss){
        let guildDQs = this.dqs.get(guildId)
        if (diff){
            guildDQs = guildDQs.filter(e => e.UserID != user || e.Difficulty != diff || e.Boss != boss);
        }
        else{
            guildDQs = guildDQs.filter(e => e.ID != num && e.UserID != num);
        }
        this.dqs.set(guildId, guildDQs);
        await this.saveDQs(guildId);
    }

    async getReview(guildId, id){
        const numericId = Number(id);
        return this.rrNohits.get(guildId).get(numericId);
    }

    async addReview(guildId, id, messageId, bias){
        this.rrNohits.get(guildId).set(id, { ID: messageId, Bias: bias });
        await this.saveRRs(guildId);
    }

    async removeReview(guildId, id){
        this.rrNohits.get(guildId).delete(id);
        await this.saveRRs(guildId);
    }

    async getAllReviews(guildId, bias){
        let reviews = [];
        for (const [id, rr] of this.rrNohits.get(guildId)){
            if (!bias || bias === rr.Bias){
                reviews.push(id);
            }
        }
        return reviews;
    }

    catalogue(guildId, difficulty, boss, count, verified){
        let nohitsFound = [];
        for(const nohit of this.nohits.get(guildId).values()){
            const sameDifficulty = difficulty ? nohit.Difficulty === difficulty : true;
            const sameBoss = boss ? nohit.Boss === boss : true;
            if(sameBoss && sameDifficulty){
                if(!verified || nohit.Verification === "Verified"){
                    nohitsFound.push(nohit);
                }
            }
        }
        nohitsFound.sort((a, b) => Date.parse(b.Timestamp) - Date.parse(a.Timestamp));
        return nohitsFound.slice(0, count);
    }

    catalogueDQs(guildId, difficulty, boss, count){
        const dqsFound = this.dqs.get(guildId)
            .filter(e =>
                (difficulty ? e.Difficulty === difficulty : true) &&
                (boss ? e.Boss === boss : true)
            ).sort((a, b) => Date.parse(b.Timestamp) - Date.parse(a.Timestamp));
        return dqsFound.slice(0, count);
    }

    async getJourney(guildId, id) {
        const numericId = Number(id);
        const journey = await this.fixJourney(guildId, numericId);
        await this.saveJourneys(guildId);
        return journey;
    }

    async updateJourney(guildId, newJourney){
        this.journeys.get(guildId).set(newJourney.ID, newJourney);
    }

    async fixJourney(guildId, id){
        const journey = await this.journeys.get(guildId).get(id);
        if (journey){
            journey.V = 0;
            journey.DQ = 0;
            journey.Pending = 0;
            const difficulty = this.getDifficulty(guildId, journey.Difficulty.split("-").at(-1)); // guhhhh i know but this is probably safe right
            for (const id of journey.NohitIDs){
                const nohit = await this.getNohit(guildId, id);
                if (nohit.UserComment === "Deleted"){
                    journey.removeNohit(id);
                    continue;
                }
                if (difficulty?.specialBosses.some((e) => e.textName === nohit.Boss)){
                    journey.removeNohit(id);
                    journey.addNohit(id, true);
                    continue;
                }
                if (difficulty?.bosses.some(e => e.textName === nohit.Boss)){
                    switch (nohit.Verification){
                    case "Verified":
                        journey.V++;
                        break;
                    case "Disqualified":
                        journey.DQ++;
                        break;
                    case "Pending":
                        journey.Pending++;
                        break;
                    }
                }
            }
            for (const id of journey.SpecialIDs){
                const nohit = await this.getNohit(guildId, id);
                if (nohit.UserComment === "Deleted"){
                    journey.removeNohit(id, true);
                    continue;
                }
                if (difficulty?.bosses.some((e) => e.textName === nohit.Boss)){
                    journey.removeNohit(id, true);
                    journey.addNohit(id);
                    continue;
                }
            }

            if(difficulty && journey.NohitIDs.length >= difficulty.bosses.length){
                journey.Completed = true;
                if (journey.V >= difficulty.bosses.length){
                    journey.Finished = true;
                }
            }

            return journey;
        }
    }

    async updateJourneySave(guildId, newJourney){
        this.journeys.get(guildId).set(newJourney.ID, newJourney);
        await this.saveJourneys(guildId);
    }

    async getJourneyByData(guildId, userId, difficulty, skipSave){
        for (const journey of this.journeys.get(guildId).values()) {
            const sameUser = String(journey.UserID) === String(userId);
            const sameDifficulty = journey.Difficulty === difficulty;
            if (sameUser && sameDifficulty) {
                const fixedJourney = await this.fixJourney(guildId, journey.ID);
                if (!skipSave){
                    await this.saveJourneys(guildId);
                }
                return fixedJourney;
            }
        }
        return undefined;
    }

    async deleteJourney(guildId, journey){
        journey.UserID = 0;
        journey.Difficulty = "Deleted";
        journey.NohitIDs = [];
        journey.SpecialIDs = [];
        journey.Playlist = "Deleted";
        journey.V = 0;
        journey.DQ = 0;
        journey.Pending = 0;
        journey.Completed = false;
        journey.Finished = false;
        journey.Comment = "Deleted";
        await this.updateJourneySave(guildId, journey);
    }

    async lookupCompletedJourney(guildId, id, nohit){
        return this.completedJourneys.get(guildId).find((e) => e.ID === id && e.Nohit === nohit);
    }

    async addCompletedJourney(guildId, id, bias, nohit){
        if (!this.completedJourneys.get(guildId).some((e) => e.ID === id && e.Bias === bias && e.Nohit === nohit)){
            this.completedJourneys.get(guildId).push({ID: id, Bias: bias, Ignore: false, Nohit: nohit});
            await this.saveCompleteJourneys(guildId);
        }
    }

    async removeCompletedJourney(guildId, id, nohit){
        this.completedJourneys.set(guildId, this.completedJourneys.get(guildId).filter((e) => e.ID != id || e.Nohit != nohit));
        await this.saveCompleteJourneys(guildId);
    }

    async updateCompletedJourney(guildId, completed){
        const list = this.completedJourneys.get(guildId);
        const index = list.indexOf(completed);
        if (index === -1){
            return;
        }
        list[index] = completed;
        await this.saveCompleteJourneys(guildId);
    }

    async checkJourneyCompletion(guildId, id, nohit){
        return this.completedJourneys.get(guildId).some((e) => e.ID === id && e.Nohit === nohit);
    }

    async completedJourneysList(guildId){
        return this.completedJourneys.get(guildId);
    }

    getAllNohits(guildId){
        return this.nohits.get(guildId);
    }

    getTotal(guildId){
        return this.nohits.get(guildId).size;
    }

    async reformatBackup(guildId){
        try{
            fs.rmSync(path.join(this.dataFolderPath, guildId, "/Backup/Translations"), { recursive: true });
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/ChenRolePaused.txt"));
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/Debug.txt"));
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/IgnoredJourneys.json"));
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/JoeyRolePaused.txt"));
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/PlaylistsData.json"));
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/Token.txt"));
            fs.unlinkSync(path.join(this.dataFolderPath, guildId, "/Backup/UserLanguagePairs.json"));
        }
        catch(err){
            console.log(err);
        }
    }

    async saveNohits(guildId){
        const items = Array.from(this.nohits.get(guildId).values());
        writeJsonAtomic(this.nohitPath(guildId), JSON.stringify(items, null, 2));
    }

    async saveJourneys(guildId){
        const items = Array.from(this.journeys.get(guildId).values())
        writeJsonAtomic(this.journeyPath(guildId), JSON.stringify(items, null, 2));
    }

    async saveAliases(guildId){
        const items = Array.from(this.aliases.get(guildId).entries()).map(([alias, boss]) => ({ alias, boss }));
        writeJsonAtomic(this.aliasPath(guildId, this), JSON.stringify(items, null, 2));
    }

    async saveDifficulties(guildId){
        const items = Array.from(this.difficulties.get(guildId).values());
        writeJsonAtomic(this.difficultyPath(guildId), JSON.stringify(items, null, 2));
    }

    async saveRRs(guildId){
        const items = Array.from(this.rrNohits.get(guildId).entries()).map(([id, message]) => ({ id, message }));
        writeJsonAtomic(this.rrPath(guildId, this), JSON.stringify(items, null, 2));
    }
    
    async saveCompleteJourneys(guildId){
        const items = this.completedJourneys.get(guildId);
        writeJsonAtomic(this.completePath(guildId, this), JSON.stringify(items, null, 2));
    }
    
    async saveDQs(guildId){
        const items = this.dqs.get(guildId);
        writeJsonAtomic(this.dqsPath(guildId, this), JSON.stringify(items, null, 2));
    }

}
module.exports = JsonNohitDataAccess;
