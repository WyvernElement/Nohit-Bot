const NohitService = require("./NohitService.js");
const ModerationService = require("./ModerationService.js");
const DiscordService = require("./DiscordService.js");

const REVENGEANCE_DEATH_CUTOFFS = [
    { before: Date.UTC(2020, 3, 1), count: 39 },
    { before: Date.UTC(2021, 10, 16), count: 40 },
    { before: Date.UTC(2022, 7, 4), count: 41 },
    { before: Date.UTC(2024, 0, 25), count: 43 }
];

function revengeanceDeathCount(latestMs) {
    if (latestMs == null) {
        return 44;
    }
    for (const cutoff of REVENGEANCE_DEATH_CUTOFFS) {
        if (latestMs < cutoff.before) {
            return cutoff.count;
        }
    }
    return 44;
}

function isBossRushName(boss) {
    return typeof boss === "string" && boss.toLowerCase().replace(/[\s_-]+/g, "") === "bossrush";
}

function difficultyParts(difficultyText) {
    return String(difficultyText ?? "").split("-").map(part => part.trim()).filter(Boolean);
}

function completedJourneyBias(guildId, difficultyText){
    const resolved = NohitService.resolveDifficulty(guildId, difficultyText);
    if (resolved?.base){
        return resolved.base.bias;
    }
    if (typeof difficultyText !== "string"){
        return undefined;
    }
    const baseToken = difficultyParts(difficultyText).at(-1);
    const found = baseToken ? NohitService.findDifficulty(guildId, baseToken, false) : undefined;
    if (!found || found.isModifier || found.bias == null){
        return undefined;
    }
    return found.bias;
}

function completionThreshold(difficultyText, latestMs){
    const parts = difficultyParts(difficultyText);
    const base = parts.at(-1)?.toLowerCase();
    if (base === "bossrush"){
        const mode = parts.at(-2)?.toLowerCase();
        if (parts.length === 1 || mode === "infernum"){
            return 1;
        }
        return undefined;
    }
    if (base === "empyreal"){
        return 3;
    }
    if (base === "infernum"){
        return 47;
    }
    if (base === "malice"){
        return 41;
    }
    if (base === "death" || base === "revengeance"){
        return revengeanceDeathCount(latestMs);
    }
    return undefined;
}

async function verifiedBossSummary(guildId, journey){
    const bosses = new Set();
    let latest = null;
    const base = NohitService.resolveDifficulty(guildId, journey.Difficulty)?.base;
    const skipBossRush = difficultyParts(journey.Difficulty).at(-1)?.toLowerCase() !== "bossrush";
    for (const id of journey.NohitIDs ?? []){
        const nohit = await NohitService.lookup(guildId, id);
        if (!nohit || nohit.Verification !== "Verified" || nohit.UserComment === "Deleted"){
            continue;
        }
        if (skipBossRush && isBossRushName(nohit.Boss)){
            continue;
        }
        const resolvedBoss = base && NohitService.resolveBoss(guildId, base, nohit.Boss);
        if (resolvedBoss && base.specialBosses?.includes(resolvedBoss)){
            continue;
        }
        bosses.add(nohit.Boss);
        const time = Date.parse(nohit.Timestamp);
        if (!Number.isNaN(time) && (latest == null || time > latest)){
            latest = time;
        }
    }
    return { count: bosses.size, latest };
}

const REQUIRED_IMPORT_ROLES = [
    "Revengeance",
    "Death",
    "Malice",
    "Infernum",
    "Empyreal",
    "Defiled",
    "Shroomed",
    "Boss Rush",
    "Infernum Boss Rush"
];

async function missingImportRoles(guildId){
    const associated = await ModerationService.getAssignableRoles(guildId);
    return REQUIRED_IMPORT_ROLES.filter(name => !associated?.has(name));
}

async function assignCompletedRoleIDs(guildId){
    const journeys = NohitService.nohitData.journeys.get(guildId);
    const nohits = NohitService.nohitData.nohits.get(guildId);
    if (!journeys || !nohits){
        return 0;
    }
    let rolesAdded = 0;
    for (const journey of journeys.values()){
        const summary = await verifiedBossSummary(guildId, journey);
        const required = completionThreshold(journey.Difficulty, summary.latest);
        if (required == null || summary.count < required){
            continue;
        }
        journey.Completed = true;
        journey.Finished = true;
        const roleNames = [];
        for (const part of difficultyParts(journey.Difficulty)) {
            const found = NohitService.findDifficulty(guildId, part, false);
            if (found) {
                roleNames.push(found.name);
            }
        }
        for (const roleName of roleNames){
            if (await ModerationService.grantUserRole(guildId, journey.UserID, roleName)){
                rolesAdded++;
            }
        }
    }
    for (const nohit of nohits.values()){
        if (!isBossRushName(nohit.Boss) || nohit.Verification !== "Verified" || nohit.UserComment === "Deleted"){
            continue;
        }
        const base = difficultyParts(nohit.Difficulty).at(-1)?.toLowerCase();
        const roleName = base === "infernum"
            ? "Infernum Boss Rush"
            : (base === "death" || base === "revengeance")
                ? "Boss Rush"
                : undefined;
        if (roleName && await ModerationService.grantUserRole(guildId, nohit.UserID, roleName)){
            rolesAdded++;
        }
    }
    if (rolesAdded > 0){
        await NohitService.userData.saveUsers(guildId);
    }
    return rolesAdded;
}

async function reformatCompletedJourneys(guildId){
    const ignore = NohitService.nohitData.importIgnoredJourneys(guildId);
    const list = await NohitService.completedJourneysList(guildId);
    if (!list[0]?.UserID){
        return;
    }
    for (let i = 0; i < list.length; i++){
        const journey = await NohitService.lookupByUser(guildId, list[i].UserID, list[i].Difficulty);
        if (!journey){
            list.splice(i--, 1);
            continue;
        }
        const bias = completedJourneyBias(guildId, journey?.Difficulty);
        if (bias == null){
            list.splice(i--, 1);
            continue;
        }
        const ignored = ignore.some((e) => e.Key === journey.UserID && e.Value === journey.Difficulty);
        list[i] = { ID: journey?.ID, Bias: bias, Ignored: ignored, Nohit: false };
    }
    await NohitService.nohitData.saveCompleteJourneys(guildId);
}

async function run(guildId, guild){
    for (const nohit of NohitService.nohitData.nohits.get(guildId).values()){
        const boss = NohitService.resolveBoss(guildId, NohitService.resolveDifficulty(guildId, nohit.Difficulty)?.base, nohit.Boss.replaceAll(" ", ""));
        nohit.Boss = boss?.textName ?? nohit.Boss;
    }
    await NohitService.nohitData.saveNohits(guildId);
    await NohitService.nohitData.archiveDQs(guildId);
    await NohitService.nohitData.buildJourneysFromNohitBotv2(guildId);
    await NohitService.addJourneyAssociation(guildId);
    const rolesAdded = await assignCompletedRoleIDs(guildId);
    await reformatCompletedJourneys(guildId);
    await NohitService.nohitData.reformatBackup(guildId);

    for (const [userId, value] of guild.members.cache){
        const roles = value.roles.cache.keys();
        if (roles.some(e => ['1574254588499071056', '1577455432883118301'].includes(e))){
            await ModerationService.grantUserRole(guildId, userId, 'Eternity')
            const roles = await ModerationService.getAssignableRoles(guildId);
            let member = await ModerationService.getUser(guildId, userId);
            await DiscordService.displayRole(guildId, member, 'Eternity', roles);
        }
        if (roles.some(e => ['1577455243203969134', '1574255267896623154'].includes(e))){
            await ModerationService.grantUserRole(guildId, userId, 'Masochist')
            const roles = await ModerationService.getAssignableRoles(guildId);
            let member = await ModerationService.getUser(guildId, userId);
            await DiscordService.displayRole(guildId, member, 'Masochist', roles);
        }
    }

    return rolesAdded;
}

module.exports = {
    run,
    missingImportRoles
};
