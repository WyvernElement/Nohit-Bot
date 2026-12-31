const JsonNohitDataAccess = require("../dataaccess/JsonNohitDataAccess");
const JsonUserDataAccess = require("../dataaccess/JsonUserDataAccess");
const { Nohit } = require("../objects/Nohit");
const { Difficulty } = require("../objects/Difficulty");
const { Boss } = require("../objects/Boss");
const {Journey} = require("../objects/Journey");
const { User } = require("../objects/User");

const DiscordService = require("../service/DiscordService.js");
const ModerationService = require("../service/ModerationService");
const { GuildOnboarding } = require("discord.js");

function fitDiscordMessage(message, limit = 2000) {
    if (typeof message !== "string" || message.length <= limit) {
        return message;
    }
    const note = "\n…";
    const max = limit - note.length;
    let end = message.lastIndexOf("\n", max);
    if (end <= 0) {
        end = max;
    }
    return message.slice(0, end) + note;
}

class NohitService {

    constructor(
        nohitData = new JsonNohitDataAccess(),
        userData = new JsonUserDataAccess()
    ) {
        this.nohitData = nohitData;
        this.userData = userData;
        for (const [guild, journeys] of nohitData.journeys){
            this.addJourneyAssociation(guild);
        }
    }

    ensureGuild(guildId){
        this.userData.ensureGuild(guildId);
        this.nohitData.ensureGuild(guildId);
    }

    async addJourneyAssociation(guildId){
        for (const [id, journey] of this.nohitData.journeys.get(guildId)){
            const user = await this.userData.getUser(guildId, journey.UserID);
            await user.addJourney(journey.Difficulty, id);
        }
    }
    
    async lookup(guildId, id){
        const nohit = await this.nohitData.getNohit(guildId, id);
        return nohit;
    }

    async findIdentifiers(guildId, difficulty, boss){
        const resolved = this.resolveDifficulty(guildId, difficulty);
        const difficultyName = resolved ? resolved.standard : difficulty;
        const resolvedBoss = resolved ? this.resolveBoss(guildId, resolved.base, boss) : undefined;
        const bossName = resolvedBoss?.textName ?? this.nohitData.getBoss(guildId, this.nohitData.getBoss(guildId, boss)) ?? boss;
        return { Difficulty: difficultyName, Boss: bossName };
    }

    async lookupByBoss(guildId, userId, difficulty, boss){
        const { Difficulty, Boss } = await this.findIdentifiers(guildId, difficulty, boss);
        const nohit = await this.nohitData.getNohitByData(guildId, userId, Difficulty, Boss);
        return nohit;
    }

    async lookupDQ(guildId, id){
        const nohit = await this.nohitData.getDQ(guildId, id);
        return nohit;
    }
    
    async lookupDQByBoss(guildId, difficulty, boss){
        const { Difficulty, Boss } = await this.findIdentifiers(guildId, difficulty, boss);
        const nohit = await this.nohitData.getDQByData(guildId, Difficulty, Boss);
        return nohit;
    }

    async addBlacklist(guildId, user, key, value){
        const flag = user.addBlacklist(key, value);
        await this.userData.addUser(guildId, user.ID, user);
        if (flag){
            if (Number.isFinite(Number(key))){
                await this.nohitData.filterDQs(guildId, key);
            }
            else{
                await this.nohitData.filterDQs(guildId, undefined, user.ID, key, value);
            }
        }
        else{
            const nohit = await this.lookup(guildId, key) ?? await this.lookupByBoss(guildId, user.ID, key, value);
            if (nohit && nohit.Verification === "Disqualified"){
                await this.nohitData.archiveDQ(guildId, nohit);
            }
        }
        return flag;
    }

    async archiveOptOut(guildId, user){
        user.archiveOptOut = !user.archiveOptOut;
        await this.userData.addUser(guildId, user.ID, user);
        if (user.archiveOptOut){
            await this.nohitData.filterDQs(guildId, user.ID);
        }
        else{
            for (const jid of user.OwnedNohits.values()){
                const journey = await this.lookupJourney(guildId, jid);
                const ids = journey.NohitIDs.concat(journey.SpecialIDs);
                for (const id of ids){
                    const nohit = await this.lookup(guildId, id);
                    if (nohit && nohit.Verification === "Disqualified"){
                        await this.nohitData.archiveDQ(guildId, nohit);
                    }
                }
            }
        }
        return user.archiveOptOut;
    }

    async lookupReview(guildId, id){
       return await this.nohitData.getReview(guildId, id);
    }

    async addReview(guildId, id, messageId, bias){
        await this.nohitData.addReview(guildId, id, messageId, bias);
        const config = await ModerationService.getConfig(guildId);
        try {
            await DiscordService.editMessageInChannel(config.nohitQueueChannel, config.rrQueueMessage, await this.getReviewsComment(guildId));
        }
        catch (e) {
            console.error(e);
        }
        const reviewChannel = config.reviewChannels.get(bias);
        try {
            await DiscordService.editMessageInChannel(reviewChannel.ID, reviewChannel.RR, await this.getReviewsComment(guildId, bias));
        }
        catch (e) {
            console.error(e);
        }
    }

    async removeReview(guildId, id){
        const bias = (await this.nohitData.getReview(guildId, id))?.Bias;
        if (bias){
            await this.nohitData.removeReview(guildId, id);
            const config = await ModerationService.getConfig(guildId);
            try {
                await DiscordService.editMessageInChannel(config.nohitQueueChannel, config.rrQueueMessage, await this.getReviewsComment(guildId));
            }
            catch (e) {
                console.error(e);
            }
            const reviewChannel = config.reviewChannels.get(bias);
            try {
                await DiscordService.editMessageInChannel(reviewChannel.ID, reviewChannel.RR, await this.getReviewsComment(guildId, bias));
            }
            catch (e) {
                console.error(e);
            }
        }
    }

    async getReviewsComment(guildId, bias){
        const ids = await this.nohitData.getAllReviews(guildId, bias);
        let message = `** **\n\n\n⋆.˚ —★ ─⟢───⟢───⟢───⟢───⟢───⟢───⟢───⟢───⟢─ ★— ˚.⋆
\n\t\t✰ **__Nohits currently pending a requested review:__** ✰`;
        if (ids.length === 0){
            message += "\n~✦~ None! ;3c"
        }
        else{
            const rem = ids - 20
            for (const id of ids.slice(0, 20)){
                const nohit = await this.lookup(guildId, id);
                message += `\n\t\t~✦~     **[${id}] ${nohit.Boss}** on **${nohit.Difficulty}** by <@${nohit.UserID}>`
            }
            if (rem > 0){
                message += `... *+${rem}*`
            }
        }
        message += `\n\n⋆.˚ —★ ─⟢───⟢───⟢───⟢───⟢───⟢───⟢───⟢───⟢─ ★— ˚.⋆`
        return fitDiscordMessage(message);
    }

    async catalogue(guildId, difficulty, boss, count, verified){
        const { Difficulty, Boss } = await this.findIdentifiers(guildId, difficulty, boss);
        const nohitCatalogue = await this.nohitData.catalogue(guildId, Difficulty, Boss, count, verified);
        return nohitCatalogue;
    }

    async catalogueDQs(guildId, difficulty, boss, count){
        const { Difficulty, Boss } = await this.findIdentifiers(guildId, difficulty, boss);
        const nohitCatalogue = await this.nohitData.catalogueDQs(guildId, Difficulty, Boss, count);
        return nohitCatalogue;
    }

    async lookupJourney(guildId, id){
        const journey = await this.nohitData.getJourney(guildId, id);
        return journey;
    }

    async lookupByUser(guildId, userId, difficulty){
        const resolved = this.resolveDifficulty(guildId, difficulty);
        const difficultyName = resolved ? resolved.standard : difficulty;
        const journey = await this.nohitData.getJourneyByData(guildId, userId, difficultyName);
        return journey;
    }

    async journeyComment(guildId, journey, comment){
        journey.Comment = comment.slice(0, 1000);
        await this.nohitData.updateJourneySave(guildId, journey);
    }

    async completeJourney(guildId, journey){
        if(journey.Finished){
            journey.Finished = false;
        }
        else{
            journey.Finished = true;
        }
        await this.nohitData.updateJourneySave(guildId, journey);
        return journey;
    }

    async deleteJourney(guild, journey){
        await this.nohitData.removeCompletedJourney(guild, journey.ID, false);
        const bias = this.resolveDifficulty(guild, journey.Difficulty)?.base.bias;
        await this.updatePinnedQueueMessages(guild, bias);
        await this.nohitData.deleteJourney(guild, journey);
    }

    async submit(guildId, userId, difficulty, boss, url, comment){
        const resolved = this.resolveDifficulty(guildId, difficulty);
        if (!resolved) {
            return undefined; //mmm I should change this to be something specific for the text
        }
        const resolvedBoss = this.resolveBoss(guildId, resolved.base, boss);
        if (!resolvedBoss) {
            return undefined; //this one too
        }
        const existingNohit = await this.lookupByBoss(guildId, userId, difficulty, boss);
        const id = existingNohit ? existingNohit.ID : (await this.nohitData.generateID(guildId));
        const newNohit = new Nohit(id, userId, resolved.standard, resolvedBoss.textName, url, comment);
        await this.nohitData.submitNohit(guildId, newNohit);
        const user = await this.userData.getUser(guildId, userId);
        let journey = await this.nohitData.getJourneyByData(guildId, userId, resolved.standard);
        if(!journey){
            journey = await this.createJourney(guildId, userId, resolved.standard);
        }
        journey.addNohit(id, resolvedBoss.special);
        user.addJourney(resolved.standard, journey.ID);
        await this.nohitData.updateJourneySave(guildId, journey);
        await this.userData.updateUser(guildId, userId, user);
        return newNohit;
    }

    async createJourney(guildId, user, difficulty){
        const journey = new Journey((await this.nohitData.generateJourneyID(guildId)), user, difficulty);
        return journey;
    }

    async deleteNohit(guildId, nohit){
        await this.removeReview(guildId, nohit.ID);
        await this.nohitData.removeCompletedJourney(guildId, nohit.ID, true);
        const bias = this.resolveDifficulty(guildId, nohit.Difficulty)?.base.bias;
        await this.updatePinnedQueueMessages(guildId, bias);
        await this.nohitData.deleteNohit(guildId, nohit);
    }

    async recomment(guildId, id, newComment){
        const nohit = await this.nohitData.getNohit(guildId, id);
        nohit.UserComment = newComment.slice(0, 1024);
        await this.nohitData.submitNohit(guildId, nohit);
    }

    async lookupCompletedJourney(guildId, id, nohit){
        return await this.nohitData.lookupCompletedJourney(guildId, id, nohit);
    }

    async addCompletedJourney(guildId, id, bias, nohit){
        await this.nohitData.addCompletedJourney(guildId, id, bias, nohit);
        await this.updatePinnedQueueMessages(guildId, bias);
    }

    async removeCompletedJourney(guildId, id, bias, nohit){
        await this.nohitData.removeCompletedJourney(guildId, id, nohit);
        await this.updatePinnedQueueMessages(guildId, bias);
    }

    async ignoreJourney(guildId, id, nohit){
        const completed = await this.lookupCompletedJourney(guildId, id, nohit);
        if (completed){
            completed.Ignored = !completed.Ignored;
            await this.nohitData.updateCompletedJourney(guildId, completed);
            await this.updatePinnedQueueMessages(guildId, completed.Bias);
        }
        return completed;
    }

    async getAliasesComment(guildId){
        let message = "**Current list of judges and their aliases for !requestreview:**\n";
        for (const judge of this.userData.getJudges(guildId)){
            const aliases = [judge.DefaultAlias, ...judge.Aliases].join("`, `");
            message += `\n${judge.Emoji ?? ":sparkles:"} <@${judge.JudgeID}>: \`${aliases}\``;
        }
        return message;
    }

    async updatePinnedQueueMessages(guildId, bias){
        const config = await ModerationService.getConfig(guildId);
        try {
            await DiscordService.editMessageInChannel(config.nohitQueueChannel, config.journeyQueueMessage, await this.getQueueComment(guildId));
        }
        catch (e) {
            console.error(e);
        }
        const reviewChannel = config.reviewChannels.get(bias);
        try {
            await DiscordService.editMessageInChannel(reviewChannel.ID, reviewChannel.Queue, await this.getQueueComment(guildId, bias));
        }
        catch (e) {
            console.error(e);
        }
    }

    async getQueueComment(guildId, bias){
        let message = `**┌──────── ⋆⋅☆⋆♡⋆☆⋅⋆ ────────┐**
    ♡**__Finished nohit journeys that currently need judging__**♡`
        let count = 0;
        const { journeys: objects, remaining: rem } = await this.getViableCompletedJourneys(guildId, bias, true, true, 10);
        for (const obj of objects){
            count++;
            const journey = await this.lookupJourney(guildId, obj.ID);
            message += `\n${count}. **[${journey.ID}]** - <@${journey.UserID}> (${journey.Difficulty})`;
        }
        if (count === 0){
            message += `\n\t֎ None! :3 ֎`;
        }
        if (rem > 0){
            message += `... *+${rem}*`;
        }
        message += `\n**└──────── ⋆⋅☆⋆♡⋆☆⋅⋆ ────────┘**

•⋅⋅•⋅⊰⋅⋅•⋅⋅•⋅⊰⋅•⋅⋅•∙∘☽༓☾∘∙•⋅⋅•⋅⊰⋅•⋅⋅•⋅⋅⊰⋅•⋅⋅•
    ❅**__Finished miscellaneous nohit journeys__ **❅`
        count = 0;
        const { journeys: objects2, remaining: rem2 } = await this.getViableCompletedJourneys(guildId, bias, true, false, 8);
        for (const obj of objects2){
            count++;
            if (obj.Nohit){
                const nohit = await this.lookup(guildId, obj.ID);
                message += `\n${count}. **[${nohit.ID}]** - <@${nohit.UserID}> ${nohit.Boss} (${nohit.Difficulty})`;
            }
            else{
                const journey = await this.lookupJourney(guildId, obj.ID);
                message += `\n${count}. **[${journey.ID}]** - <@${journey.UserID}> (${journey.Difficulty})`;
            }
        }
        if (count === 0){
            message += `\n\t֎ None! :3 ֎`;
        }
        if (rem2 > 0){
            message += `... *+${rem2}*`;
        }
        message += `\n•⋅⋅•⋅⊰⋅⋅•⋅⋅•⋅⊰⋅•⋅⋅•∙∘☽༓☾∘∙•⋅⋅•⋅⊰⋅•⋅⋅•⋅⋅⊰⋅•⋅⋅•

✿•∘ɷ∘•✿••✿•∘ɷ∘•✿•✿•∘ɷ∘•✿••✿•∘ɷ∘•✿
    ✰**__Completed journeys with DQs__**✰`
        count = 0;
        const { journeys: objects3, remaining: rem3 } = await this.getViableCompletedJourneys(guildId, bias, false, 7);
        for (const obj of objects3){
            count++;
            const journey = await this.lookupJourney(guildId, obj.ID);
            message += `\n${count}. **[${journey.ID}]** - <@${journey.UserID}> (${journey.Difficulty} | ${journey.DQ})`;
        }
        if (count === 0){
            message += `\n\t֎ None! :3 ֎`;
        }
        if (rem3 > 0){
            message += `\n... *+${rem3}*`;
        }
        message += `\n✿•∘ɷ∘•✿••✿•∘ɷ∘•✿•✿•∘ɷ∘•✿••✿•∘ɷ∘•✿`
        return fitDiscordMessage(message);
    }

    async checkJourneyCompletion(guildId, id, nohit){
        return await this.nohitData.checkJourneyCompletion(guildId, id, nohit);
    }

    async completedJourneysList(guildId){
        return await this.nohitData.completedJourneysList(guildId);
    }

    async getViableCompletedJourneys(guildId, bias, filterDQs, filterMisc, max){
        let list = await this.nohitData.completedJourneysList(guildId);
        let map = [];
        for (const obj of list){
            if (obj.Ignored){
                map.push(false);
                continue;
            }
            if (obj.Nohit){
                const nohit = await this.lookup(guildId, obj.ID);
                if (nohit.UserID === 0){
                    await this.nohitData.removeCompletedJourney(guildId, nohit.ID, true);
                    map.push(false);
                    continue;
                }
                if (filterMisc || !filterDQs || (bias && obj.Bias !== bias)){
                    map.push(false);
                    continue;
                }
                map.push(true);
                continue;
            }
            let journey = await this.lookupJourney(guildId, obj.ID);
            if (!journey && obj.UserID != null && obj.Difficulty) {
                journey = await this.lookupByUser(guildId, obj.UserID, obj.Difficulty);
                if (journey) {
                    obj.ID = journey.ID;
                }
            }
            if (!journey) {
                map.push(false);
                continue;
            }
            if (bias && obj.Bias !== bias){
                map.push(false);
                continue;
            }
            if (filterMisc !== undefined){
                const diff = this.resolveDifficulty(guildId, journey.Difficulty)?.base;
                if (!diff){
                    await this.nohitData.removeCompletedJourney(guildId, journey.ID, false);
                    map.push(false);
                    continue;
                }
                if (diff.special === filterMisc){
                    map.push(false);
                    continue;
                }
            }
            if (filterDQs){
                map.push(journey.DQ === 0 && journey.Pending > 0);
            }
            else{
                map.push(journey.DQ !== 0);
            }
        }
        list = list.filter((e, i) => map[i])
        return { journeys: list.slice(0, max ?? 10), remaining: list.length - (max ?? 10)};
    }

    async nohitStats(guildId){
        let Stats = {
            V: 0,
            DQ: 0,
            P: 0,
            D: 0,
            L: 0,
            T: 0
        };
        const Bosses = new Map();
        const Diffs = new Map();
        const Users = new Map();
        for (const nohit of this.nohitData.nohits.get(guildId).values()){
            if (nohit.UserComment === "Deleted"){
                Stats.D++;
                continue;
            }
            const resolved = this.resolveDifficulty(guildId, nohit.Difficulty);
            if (!resolved){
                continue;
            }
            const resolvedBoss = this.resolveBoss(guildId, resolved.base, nohit.Boss);
            if (!resolvedBoss){
                Stats.L++
                continue;
            }

            if (!Bosses.has(nohit.Boss)){
                Bosses.set(nohit.Boss,{
                    V: 0,
                    DQ: 0,
                    P: 0,
                    T: 0,
                    Special: resolved.base.special || resolvedBoss.special
                });
            }
            if (!Users.has(nohit.UserID)){
                Users.set(nohit.UserID,{
                    V: 0,
                    T: 0
                });
            }
            const boss = Bosses.get(nohit.Boss);
            const user = Users.get(nohit.UserID);
            for (const name of resolved.standard.split("-")){
                if (!Diffs.has(name)){
                    Diffs.set(name, {
                        V: 0,
                        DQ: 0,
                        P: 0,
                        T: 0
                    });
                }
                const diff = Diffs.get(name);
                switch (nohit.Verification){
                    case "Verified":
                        diff.V++;
                        break;
                    case "Disqualified":
                        diff.DQ++;
                        break;
                    case "Pending":
                        diff.P++;
                        break;
                }
                
                diff.T++;
            }

            switch (nohit.Verification){
                case "Verified":
                    Stats.V++;
                    boss.V++;
                    user.V++
                    break;
                case "Disqualified":
                    Stats.DQ++;
                    boss.DQ++;
                    break;
                case "Pending":
                    Stats.P++;
                    boss.P++;
                    break;
            }
            
            Stats.T++;
            boss.T++;
            user.T++;
        }

        const Top = {
            Total: [...Users.entries()].sort((a, b) => b[1].T - a[1].T),
            Verified: [...Users.entries()].sort((a, b) => b[1].V - a[1].V)
        };

        return { Stats, Diffs, Bosses, Top }
    }

    async journeyStats(guildId){
        let Stats = {
            T: 0,
            C: 0,
            F: 0,
            P: 0,
        };
        const Diffs = new Map();
        const Users = new Map();
        for (const journey of this.nohitData.journeys.get(guildId).values()){
            const diffObj = this.resolveDifficulty(guildId, journey.Difficulty)?.base;
            if (!diffObj){
                continue;
            }

            if (!Diffs.has(journey.Difficulty)){
                Diffs.set(journey.Difficulty,{
                    T: 0,
                    C: 0,
                    F: 0
                });
            }
            if (!Users.has(journey.UserID)){
                Users.set(journey.UserID,{
                    N: 0,
                    S: 0
                });
            }
            const diff = Diffs.get(journey.Difficulty);
            const user = Users.get(journey.UserID);
            const fixedJourney = await this.nohitData.fixJourney(guildId, journey.ID);
            const percent = (fixedJourney.V + fixedJourney.Pending) / diffObj.bosses.length

            Stats.T += fixedJourney.SpecialIDs.length;
            Stats.C += fixedJourney.SpecialIDs.length;
            Stats.T++;
            diff.T++;
            if (fixedJourney.Completed){
                if (diffObj.special){
                    user.S++;
                }
                else{
                    user.N++;
                }
            }
            user.S += fixedJourney.SpecialIDs.length;
            Stats.P += percent;
            
            if (journey.Completed){
                Stats.C++;
                diff.C++;

                if (journey.Finished){
                    Stats.F++;
                    diff.F++;
                }
            }
        }
        Stats.P *= 10000/Stats.T;

        const Top = [...Users.entries()].sort((a, b) => b[1].N - a[1].N);

        return { Stats, Diffs, Top }
    }

    async totalNohits(guildId){
        return this.nohitData.getTotal(guildId);
    }



    async awardTitles(guildId, user, bossCheck, skipSave, globalBossCheck){
        const config = await ModerationService.getConfig(guildId);
        const filteredTitles = config.getTitles().filter(e => !user.nohitTitles?.includes(e[0]));
        let nohits = 0;
        let journeys = 0;
        let verified = 0;
        let verifiedBoss = false;
        for (const id of user.OwnedNohits.values()){
            const journey = await this.lookupJourney(guildId, id);
            if (!this.resolveDifficulty(guildId, journey.Difficulty)){
                continue;
            }
            nohits += journey.getTotal();
            if (journey.Completed){
                journeys++;
            }
            verified += journey.V;
            for (const id of journey.SpecialIDs){
                const nohit = await this.lookup(guildId, id);
                if (nohit.Verification === "Verified"){
                        verified++;
                }
                nohits++;
            }

            if (globalBossCheck){
                for (const nid of journey.NohitIDs.concat(journey.SpecialIDs)){
                    const nohit = await this.lookup(guildId, nid)
                    if (nohit.Boss === globalBossCheck && nohit.Verification === "Verified"){
                        verifiedBoss = true;
                    }
                }
            }
        }

        let titles = [];
        for (const [name, info] of filteredTitles){
            if ((info.type === 'Nohit' && info.value <= nohits) ||
                (info.type === 'Journey' && info.value <= journeys) ||
                (info.type === 'Verified' && info.value <= verified) ||
                (info.type === 'Boss' && (info.value === bossCheck || verifiedBoss)) ||
                (info.type === 'Role' && await DiscordService.checkRole(guildId, user.ID, info.value))){
                titles.push(name);
            }
        }

        if (titles.length > 0){
            user.selectedTitle = titles.at(-1);
            user.nohitTitles.push(...titles);
            await this.userData.addUser(guildId, user.ID, user);
            if (!skipSave){
                await this.userData.saveUsers(guildId);
            }
            return titles;
        }
    }

    async addUserTitles(guildId, bossCheck){
        let added = 0;
        for (const user of this.userData.users.get(guildId).values()){
            const titles = await this.awardTitles(guildId, user, undefined, true, bossCheck);
            if (titles){
                added += titles.length;
            }
        }
        await this.userData.saveUsers(guildId);
        return added;
    }

    async removeUserTitle(guild, key){
        let removed = 0;
        for (const user of this.userData.users.get(guild).values()){
            const index = user.nohitTitles.indexOf(key);
            if (index !== -1){
                user.nohitTitles.splice(index, 1);
                if (user.selectedTitle === key){
                    user.selectedTitle = user.nohitTitles.at(-1);
                }
                removed++;
            }
        }
        await this.userData.saveUsers(guild);
        return removed;
    }

    resolveBoss(guildId, difficulty, token){
        if (!difficulty || typeof token !== "string") {
            return undefined;
        }
        const aliased = this.nohitData.getBoss(guildId, token);
        const names = aliased ? [token, aliased] : [token];
        let returnBoss = difficulty.bosses?.find(boss => names.some(e => [boss.name, boss.textName, boss.textName.replaceAll(" ", "")].includes(e))) ??
            difficulty.specialBosses?.find(boss => names.some(e => [boss.name, boss.textName, boss.textName.replaceAll(" ", "")].includes(e)));
        return returnBoss;
    }

    async findBoss(guildId, token) {
        const difficulties = await this.nohitData.getDifficulties(guildId)
        for (const difficulty of difficulties.values()){
            const boss = this.resolveBoss(guildId, difficulty, token);
            if(boss){
                return boss.textName;
            }
        }
        return null;
    }

    resolveDifficulty(guildId, difficultyText){
        if (typeof difficultyText !== "string" || difficultyText.trim() === "") {
            return undefined;
        }
        const parts = difficultyText.split("-").map(part => part.trim()).filter(Boolean);
        if (parts.length === 0) {
            return undefined;
        }
        const difficulties = parts.map(part => this.findDifficulty(guildId, part, true));
        if (difficulties.some(difficulty => difficulty === undefined)) {
            return undefined;
        }
        let mix = difficulties.filter(parsed => parsed.modifier);
        let bases = difficulties.filter(difficulty => !difficulty.isModifier && !difficulty.diff && !difficulty.modifier);
        let modifiers = difficulties.filter(difficulty => difficulty.isModifier);
        if (mix.length > 0){
            if (bases.length === 0){
                bases = [mix.pop().diff, ...bases];
                modifiers = [...mix.flatMap(parsed => parsed.modifier), ...modifiers];
            }
            else{
                modifiers = [...mix.flatMap(parsed => parsed.modifier), ...modifiers];
            }
            if (modifiers.some(mod => modifiers.indexOf(mod) !== modifiers.lastIndexOf(mod))){
                return undefined;
            }
        }
        if (bases.length !== 1) {
            return undefined;
        }
        const base = bases[0];
        for (const modifier of modifiers) {
            if (!base.allowedModifiers.has(modifier.name)) {
                return undefined;
            }
        }
        const orderedModifiers = [...base.allowedModifiers?.keys()].filter(name =>
            modifiers.some(modifier => modifier.name === name)
        );
        const standard = [...orderedModifiers, base.name].join("-");
        const emojis = [...orderedModifiers.map(e => this.findDifficulty(guildId, e)?.emoji ?? ""), base.emoji ?? ""];
        return { base, standard, emojis };
    }

    findDifficulty(guildId, token, mod){
        const direct = this.nohitData.getDifficulty(guildId, token);
        if (direct) {
            return direct;
        }
        let modifier;
        let diff;
        for (const difficulty of this.nohitData.difficulties.get(guildId).values()) {
            if (difficulty.abbreviation === token.toLowerCase()) {
                if (mod){
                    if (difficulty.isModifier){
                        modifier = difficulty;
                    }
                    else{
                        diff = difficulty;
                    }
                }
                else{
                    return difficulty
                }
            }
        }
        if (token.length > 2){
        for (const difficulty of this.nohitData.difficulties.get(guildId).values()) {
                if (difficulty.name.toLowerCase().includes(token.toLowerCase())) {
                    if (mod){
                        if(!diff){
                            diff = difficulty;
                        }
                        if(!modifier){
                            modifier = difficulty;
                        }
                    }
                    else{
                        return difficulty;
                    }
                }
            }
        }
        if (mod){
            if (!modifier || modifier === diff){
                return diff;
            }
            if (!diff){
                return modifier;
            }
            return { diff, modifier };
        }
        return undefined;
    }

    async addJudge(guildId, id, alias, emoji, quote){
        await this.userData.addJudge(guildId, id, alias, emoji, quote);
        const config = await ModerationService.getConfig(guildId);
        try {
            await DiscordService.editMessageInChannel(config.botCommandsChannel, config.currentJudgesMessage, await this.getAliasesComment(guildId));
        }
        catch (e){
            console.error(e);
        }
    }

    async removeJudge(guildId, id){
        const judge = await this.userData.removeJudge(guildId, id);
        const config = await ModerationService.getConfig(guildId);
        try {
            await DiscordService.editMessageInChannel(config.botCommandsChannel, config.currentJudgesMessage, await this.getAliasesComment(guildId));
        }
        catch (e){
            console.error(e);
        }
        return judge;
    }

    checkJudge(guildId, id){
        return this.userData.getJudge(guildId, id) ?? false;
    }

    async setJudgeAliases(guildId, id, aliases){
        await this.userData.setJudgeAliases(guildId, id, aliases);
        const config = await ModerationService.getConfig(guildId);
        try {
            await DiscordService.editMessageInChannel(config.botCommandsChannel, config.currentJudgesMessage, await this.getAliasesComment(guildId));
        }
        catch (e){
            console.error(e);
        }
    }

    async createDifficulty(guildId, name, abbreviation, isModifier, bias, emoji){
        if (typeof name !== "string" || name.trim() === "") {
            return undefined;
        }
        if (typeof abbreviation !== "string" || abbreviation.trim() === "") {
            return undefined;
        }
        if(typeof emoji !== "string" || emoji.trim() === ""){
            return undefined;
        }
        const trimmedName = name.trim();
        const trimmedAbbrev = abbreviation.trim().toLowerCase();
        if (this.nohitData.getDifficulty(guildId, trimmedName)) {
            return { conflict: "name" };
        }
        for (const difficulty of this.nohitData.difficulties.get(guildId).values()) {
            if (difficulty.abbreviation === trimmedAbbrev && difficulty.isModifier === Boolean(isModifier)) {
                return { conflict: "abbreviation" };
            }
        }
        const difficulty = new Difficulty(trimmedName, trimmedAbbrev, Boolean(isModifier), bias.trim(), emoji.trim());
        await this.nohitData.addDifficulty(guildId, difficulty);
        return difficulty;
    }

    async copyDifficulty(guildId, name, abbreviation, emoji, otherDifficulty, bias){
        if (typeof name !== "string" || name.trim() === ""){
            return undefined;
        }
        if(typeof abbreviation !== "string" || abbreviation.trim() === ""){
            return undefined;
        }
        if(typeof emoji !== "string" || emoji.trim() === ""){
            return undefined;
        }
        const trimmedName = name.trim();
        const trimmedAbbrev = abbreviation.trim().toLowerCase();
        if (this.nohitData.getDifficulty(guildId, trimmedName)) {
            return { conflict: "name" };
        }
        const otherDiff = this.findDifficulty(guildId, otherDifficulty);
        for (const difficulty of this.nohitData.difficulties.get(guildId).values()) {
            if (difficulty.abbreviation === trimmedAbbrev && !difficulty.isModifier) {
                return { conflict: "abbreviation" };
            }
        }
        const difficulty = new Difficulty(trimmedName, trimmedAbbrev, false, bias, emoji.trim());
        difficulty.copyAdd(otherDiff);
        await this.nohitData.addDifficulty(guildId, difficulty);
        return difficulty;
    }

    async modifyDifficulty(guildId, currentDifficulty, abbreviation, emoji){
        if(typeof abbreviation !== "string" || abbreviation.trim() === ""){
            return undefined;
        }
        if(typeof emoji !== "string" || emoji.trim() === ""){
            return undefined;
        }
        const trimmedAbbrev = abbreviation.trim().toLowerCase();
        for (const difficulty of this.nohitData.difficulties.get(guildId).values()) {
            if (difficulty !== currentDifficulty && difficulty.abbreviation === trimmedAbbrev && difficulty.isModifier === currentDifficulty.isModifier) {
                return { conflict: "abbreviation" };
            }
        }
        currentDifficulty.abbreviation = trimmedAbbrev;
        currentDifficulty.emoji = emoji.trim();
        await this.nohitData.addDifficulty(guildId, currentDifficulty);
        return currentDifficulty;
    }

    async deleteDifficulty(guildId, name){
        await this.nohitData.deleteDifficulty(guildId, name);
    }

    async addBoss(guildId, difficultyToken, bossName, order, textName){
        if (typeof bossName !== "string" || bossName.trim() === "") {
            return undefined;
        }
        if (typeof textName !== "string" || textName.trim() === "") {
            return undefined;
        }
        const progressionOrder = Number(order);
        if (!Number.isFinite(progressionOrder)) {
            return undefined;
        }
        const difficulty = this.resolveDifficulty(guildId, difficultyToken)?.base;
        if (!difficulty || difficulty.isModifier) {
            return undefined;
        }
        const trimmedBossName = bossName.trim().toLowerCase();
        if (difficulty.hasBoss(trimmedBossName)) {
            return { duplicate: true };
        }
        const boss = new Boss(trimmedBossName, progressionOrder, textName.trim());
        difficulty.addBoss(boss);
        await this.nohitData.addAlias(guildId, boss.name, boss.textName);
        await this.nohitData.addDifficulty(guildId, difficulty);
        return difficulty;
    }

    async modifyBoss(guildId, difficulty, boss, order, icons){
        if (order){
            boss.reOrder(order);
        }
        if (icons){
            for (const url of icons){
                if (boss.iconUrls.includes(url)){
                    boss.iconUrls.splice(boss.iconUrls.indexOf(url), 1);
                }
                else{
                    boss.iconUrls.push(url);
                }
            }
        }
        const replace = difficulty.replaceBoss(boss);
        await this.nohitData.addDifficulty(guildId, difficulty);
        return replace;
    }

    async deleteBoss(guildId, difficulty, name){
        if (difficulty.removeBoss(name)){
            await this.nohitData.addDifficulty(guildId, difficulty);
            return true;
        }
        return false;
    }

    async setPlaylist(guildId, journey, playlist){
        journey.setPlaylist(playlist);
        await this.nohitData.updateJourneySave(guildId, journey);
    }

    async addModifiers(guildId, difficulty, modifiers){
        const result = [];
        for(const modifier of modifiers){
            if(!modifier || !modifier.isModifier){
                result.push(undefined)
            }
            else if (difficulty.allowedModifiers.has(modifier.name)){
                result.push(!difficulty.removeModifier(modifier.name));
            }
            else{
                result.push(difficulty.addModifier(modifier.name));
            }
        }
        await this.nohitData.addDifficulty(guildId, difficulty);
        return result;
    }

    async toggleModifiers(guildId, difficulty, modifiers){
        const result = [];
        for(const modifier of modifiers){
            if(!modifier || !modifier.isModifier){
                result.push(null);
            }
            else{
                result.push(difficulty.toggleModifierRole(modifier.name));
            }
            await this.nohitData.addDifficulty(guildId, difficulty);
        }
        return result;
    }

    getAllAliases(guildId){
        return this.nohitData.getAliases(guildId);
    }

    async addAliases(guildId, bossName, aliases){
        const duplicate = [];
        for (const alias of aliases){
            if (this.nohitData.getBoss(guildId, alias) === bossName){
                duplicate.push(alias);
            }
            else {
                await this.nohitData.addAlias(guildId, alias, bossName);
            }
        }
        return duplicate;
    }

    async removeAliases(guildId, aliases){
        const missing = [];
        for (const alias of aliases){
            if (!this.nohitData.getBoss(guildId, alias)){
                missing.push(alias);
            }
            else {
                await this.nohitData.removeAlias(guildId, alias);
            }
        }
        return missing;
    }

    async toggleSubmissions(guildId, difficulty){

        const resolved = this.resolveDifficulty(guildId, difficulty);
        if(!resolved){
            return null;
        }
        else{
            const base = resolved.base;
            base.isSubmittable = !base.isSubmittable;
            await this.nohitData.addDifficulty(guildId, base);
            return base.isSubmittable;
        }
    }

    async archiveDQ(guildId, nohit){
        const user = this.userData.getUser(guildId, nohit.UserID);
        if (!user.archiveOptOut
            && !user.archiveBlacklist.has(String(nohit.ID))
            && user.archiveBlacklist.get(nohit.Difficulty) !== nohit.Boss){
            await this.nohitData.archiveDQ(guildId, nohit);
            return true;
        }
        return false;
    }

    async removeDQ(guildId, id){
        await this.nohitData.removeDQ(guildId, id);
    }

    async judgeRecommentID(guildId, id, newComment, judgeId){
        const nohit = await this.lookup(guildId, id);
        return await this.judgeRecommentHelper(guildId, nohit, newComment, judgeId);
    }
    async judgeRecomment(guildId, userId, difficulty, boss, newComment, judgeId){
        const nohit = await this.lookupByBoss(guildId, userId, difficulty, boss)
        return await this.judgeRecommentHelper(guildId, nohit, newComment, judgeId);
    }

    async judgeRecommentHelper(guildId, nohit, newComment, judgeId){
        if(!nohit){
            return null;
        }
        if(nohit.Verification === "Pending"){
            return "Pending";
        }
        if(judgeId !== nohit.JudgeID){
            return "Not Allowed";
        }
        nohit.JudgeComment = newComment;
        await this.nohitData.submitNohit(guildId, nohit);
        return {userId: nohit.UserID,
        id: nohit.ID};
    }

    async mergeUserData(guild, currentUser, replacingUser, swap){
        const toReplace = new Map();
        const newID = replacingUser.ID;
        const oldID = currentUser.ID;
        let journeys = 0;
        let nohits = 0;
        let deletes = 0;
        for (const jid of replacingUser.OwnedNohits.values()){
            const journey = await this.lookupJourney(guild, jid);
            const remove = new Map();
            for (const nid of journey.NohitIDs.concat(journey.SpecialIDs)){
                const nohit = await this.lookup(guild, nid);
                remove.set(nohit.Boss, nohit.ID);
            }
            toReplace.set(journey.Difficulty, remove);
        }

        for (const jid of currentUser.OwnedNohits.values()){
            const journey = await this.lookupJourney(guild, jid);
            const needingRemoval = toReplace.get(journey.Difficulty);
            for (const nid of journey.NohitIDs.concat(journey.SpecialIDs)){
                const nohit = await this.lookup(guild, nid);
                if (needingRemoval?.get(nohit.Boss)){
                    await this.deleteNohit(guild, nohit);
                    needingRemoval.delete(nohit.Boss);
                    deletes++;
                }
                else if (!swap){
                    nohit.UserID = newID;
                    await this.nohitData.setNohit(guild, nohit);
                    nohits++;
                }
            }

            if (needingRemoval){
                currentUser.OwnedNohits.delete(journey.Difficulty);
                await this.deleteJourney(guild, journey);
                toReplace.set(journey.Difficulty, needingRemoval);
            }
            else{
                journey.UserID = newID;
                await this.nohitData.updateJourney(guild, journey)
                journeys++;
            }
        }
        if (swap){
            for (const jid of replacingUser.OwnedNohits.values()){
                const journey = await this.lookupJourney(guild, jid);
                for (const nid of journey.NohitIDs.concat(journey.SpecialIDs)){
                    const nohit = await this.lookup(guild, nid);
                    nohit.UserID = oldID;
                    await this.nohitData.setNohit(guild, nohit);
                    nohits++;
                }
                journey.UserID = oldID;
                await this.nohitData.updateJourney(guild, journey)
                journeys++;
            }
        }

        for (const diff of toReplace.keys()){
            const id = replacingUser.OwnedNohits.get(diff);
            const journey = await this.lookupJourney(guild, id);
            const difficulty = this.resolveDifficulty(guild, diff)?.base;
            if (!difficulty){
                continue;
            }
            for (const [boss, nid] of toReplace.get(diff)){
                const bossObj = this.resolveBoss(guild, difficulty, boss)
                journey.addNohit(nid, bossObj.special);
            }
            await this.nohitData.updateJourney(guild, journey);
        }

        if (swap){
            const temp = Object.assign(new User(), structuredClone(currentUser));
            currentUser = Object.assign(new User(), structuredClone(replacingUser));
            replacingUser = temp;
        }
        await this.userData.removeUser(guild, currentUser.ID);
        replacingUser.OwnedNohits = new Map([...currentUser.OwnedNohits, ...replacingUser.OwnedNohits]);
        await this.userData.addUser(guild, replacingUser.ID, replacingUser);

        await this.portReplaceReviews(guild, currentUser.ID, replacingUser.ID);

        await this.nohitData.saveJourneys(guild);
        await this.nohitData.saveNohits(guild);
        await this.userData.saveUsers(guild);

        return { journeys, nohits, deletes };
    }

    async portUserData(guild, userObj, newID){
        if (userObj.OwnedNohits.size === 0){
            return;
        }
        const oldID = userObj.ID;
        await this.userData.removeUser(guild, oldID);
        userObj.ID = newID;
        await this.userData.addUser(guild, newID, userObj);

        let journeys = 0;
        let nohits = 0;
        for (const id of userObj.OwnedNohits.values()){
            const journey = await this.lookupJourney(guild, id);
            journey.UserID = newID;
            journeys++;
            await this.nohitData.updateJourney(guild, journey);
            for (const nohitId of journey.NohitIDs){
                const nohit = await this.lookup(guild, nohitId);
                nohit.UserID = newID;
                await this.nohitData.setNohit(guild, nohit);
                nohits++;
            }
            for (const specialId of journey.SpecialIDs){
                const nohit = await this.lookup(guild, specialId);
                nohit.UserID = newID;
                await this.nohitData.setNohit(guild, nohit);
                nohits++;
            }
        }

        await this.portReplaceReviews(guild, oldID, newID);

        await this.nohitData.saveJourneys(guild);
        await this.nohitData.saveNohits(guild);
        await this.userData.saveUsers(guild);

        return { journeys, nohits };
    }

    async portReplaceReviews(guildId, oldID, replacementID){
        for (const [id, nohit] of this.nohitData.getAllNohits(guildId)){
            if (nohit.JudgeID === oldID){
                nohit.JudgeID = replacementID;
                this.nohitData.setNohit(guildId, nohit);
            }
        }

        if (this.checkJudge(guildId, oldID)){
            const judge = this.userData.getJudge(guildId, oldID);
            await this.removeJudge(guildId, oldID);
            await this.addJudge(guildId, replacementID, judge.DefaultAlias, judge.Emoji, judge.Quote);
            await this.userData.setJudgeAliases(guildId, replacementID, judge.Aliases);
        }
    }
    
}
const service = new NohitService();
ModerationService.userData = service.userData;
module.exports = service;
module.exports.NohitService = NohitService;
