const fs = require("fs");
const path = require("path");

const DiscordService = require("../service/DiscordService");
const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService.js");
const {v, dq} = require("./emoji_util");

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle} = require('discord.js');
const { formatTimestamp } = require("./time_util");
const { getAliases } = require("../index.js");





async function buildNohitEmbed(nohit, guildId){
    // takes in a nohit, returns an embed
    const difficulty = NohitService.resolveDifficulty(guildId, nohit.Difficulty)?.base;
    const icons = NohitService.resolveBoss(guildId, difficulty, nohit.Boss)?.iconUrls;
    const journey = await NohitService.lookupByUser(guildId, nohit.UserID, nohit.Difficulty);
    const embed = new EmbedBuilder()
    .setColor(getColor(nohit.Verification))
    .setTitle(`${nohit.Boss} on ${nohit.Difficulty} mode`)
    .setURL(nohit.Url)
    .setAuthor({name: await DiscordService.getDisplayName(nohit.UserID, guildId), iconURL: await DiscordService.getProfilePicture(nohit.UserID, guildId)})
    .setThumbnail((icons ?? [null])[Math.floor(Math.random() * (icons?.length ?? 1))])
    .setDescription(`ID: ${nohit.ID}${journey ? '-' + journey.ID : ''}\nSubmitted on: ${formatTimestamp(nohit.Timestamp)}`)
    .addFields(
        {name: 'User Comment', value: (nohit.UserComment === "") ? "No user comment" : nohit.UserComment},
        {name: `${nohit.Verification} ${(nohit.Verification === "Pending") ? "verification": ""}`, value: (nohit.JudgeComment === "Pending") ? "No judge comment" : nohit.JudgeComment},
    )
    .setFooter({text: `${await getFooter(nohit, guildId)}`});
    return embed;
}

function getColor(Verification){
    switch(Verification){
        case "Verified":
            return 0x73B466;
        case "Disqualified":
            return 0xE03322;
        case "Pending":
            return 0xF4D848;
    }
}

function resolveEmoji(Verification){
    switch(Verification){
        case "Verified":
            return v;
        case "Disqualified":
            return dq;
        case "Pending":
            return ":question:";
    }
}

async function getFooter(nohit, guildId){
    if(nohit.Verification === "Pending"){
        return "This nohit is pending review."
    }
    else{
        return (`${nohit.Verification} by ${await DiscordService.getDisplayName(nohit.JudgeID)}`);
    }
}





async function buildCatalogueEmbed (guildId, nohits, verified, disqualified, sameDiff, sameBoss){
    //takes in array of nohits, returns embed
    const bossName = sameBoss ? nohits[0].Boss : undefined;
    const bossString = bossName ? bossName + ((await getSpecialIcons(guildId, bossName, sameDiff)) ?? '') : undefined;
    const resolved = NohitService.resolveDifficulty(guildId, sameDiff ?? nohits[0].Difficulty);
    const icons = sameBoss?.name ? NohitService.resolveBoss(guildId, resolved?.base, sameBoss.name)?.iconUrls : undefined ;
    const embed = new EmbedBuilder()
        .setColor(0xE03322)
        .setTitle(`${bossString ?? "All Bosses"}${(disqualified) ? " Disqualifications" : ""}${sameDiff ? ` on ${sameDiff} ${resolved?.emojis.join("")}` : ""}`)
        .setThumbnail((icons ?? [null])[Math.floor(Math.random() * (icons?.length ?? 1))])
        .setDescription(`Here are ${nohits.length} of the latest ${(disqualified) ? "disqualified " : ""}nohits for ${bossName ?? "all bosses"}${sameDiff ? ` on ${sameDiff}` : ""}. All are${verified? ' verified and' : ''} in descending order from most recent submission to earliest.`)
        .addFields(await constructFields(guildId, nohits, verified, !sameBoss, !sameDiff));
    return embed;
}

async function constructFields(guildId, nohits, verified, boss, diff){
    let fields = [];
    for(const nohit of nohits){
        const Difficulty = NohitService.resolveDifficulty(guildId, nohit.Difficulty);
        if (!Difficulty){
            continue;
        }
        const emoji = Difficulty.emojis.join("");
        fields.push({
            name: `**\[${nohit.ID}\] ${diff ? emoji + " " : ""}${await DiscordService.getDisplayName(nohit.UserID, guildId)}${boss ? ` - ${nohit.Boss}` : ""} - ${resolveEmoji(nohit.Verification)}**`,
            value: `[Submitted: ${formatTimestamp(nohit.Timestamp)}](${nohit.Url})`
        });
    }
    return fields;
}

async function getSpecialIcons(guild, boss, difficulty){
    // gets the icon(s) associated with a specific special boss on one or all difficulties 
    if (difficulty){
        const diff = NohitService.resolveDifficulty(guild, difficulty)
        if (diff){
            const resolved = NohitService.resolveBoss(guild, diff.base, boss);
            if (resolved?.emoji){
                return resolved.emoji;
            }
        }
    }
    else{
        const difficulties = await NohitService.nohitData.getDifficulties(guild);
        const icons = [];
        for (const [name, object] of difficulties){
            const resolved = NohitService.resolveBoss(guild, object, boss);
            if (resolved?.emoji && !icons.includes(resolved.emoji)){
                icons.push(resolved.emoji)
            }
        }
        return icons.join("");
    }
}





async function buildOverviewEmbed(guildId, user){
    let journeys = [];
    let total = 0;
    let vs = 0;
    let dqs = 0;
    for (const [difficulty, id] of user.OwnedNohits){
        const journey = await NohitService.lookupJourney(guildId, id);
        if (!NohitService.resolveDifficulty(guildId, journey.Difficulty)){
            continue;
        }
        total += journey.getTotal();
        vs += journey.V;
        dqs += journey.DQ;
        journeys.push(journey);
        for (const id of journey.SpecialIDs){
            const nohit = await NohitService.lookup(guildId, id);
            switch (nohit.Verification){
                case "Verified":
                    vs++;
                    break;
                case "Disqualified":
                    dqs++;
                    break;
            }
            total++;
        }
    }
    const embed = new EmbedBuilder()
    .setColor(Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0'))
    .setTitle(`Overview for ${await DiscordService.getDisplayName(user.ID, guildId)}`)
    .setDescription(`This user has submitted **__${total}__** total nohits, out of which:\n**${vs}** have been verified,\n**${dqs}** have been disqualified,\nand **${total - vs - dqs}** are still pending review.`)
    .addFields(
        await journeyFields(guildId, journeys)
    )
    .setFooter({text: `This user is pretty cool!`});
    return embed;
}

async function journeyFields(guildId, journeys){
    let fields = [];
    for (const j of journeys){
        if (j.NohitIDs.length + j.SpecialIDs.length === 0){
            continue;
        }
        const resolved = NohitService.resolveDifficulty(guildId, j.Difficulty);
        let special = "";
        for (const s of j.SpecialIDs){
            const nohit = await NohitService.lookup(guildId, s);
            const boss = NohitService.resolveBoss(guildId, resolved.base, nohit.Boss);
            if (boss){
                const emoji = nohit.Verification === "Pending" ? ':question:' : nohit.Verification === "Verified" ? v : dq;
                const boss = NohitService.resolveBoss(guildId, resolved.base, nohit.Boss);
                special += `\n[${nohit.Boss}](<${nohit.Url}>) ${boss ? boss.emoji + ' ' : ""}- ${emoji}`;
            }
        }
        const link = j.Playlist;
        if (link != undefined){
            special += `\n[Playlist](<${link}>)`;
        }
        fields.push({
            name: `**[${j.ID}] - ${j.Difficulty} ${resolved.emojis.join("")}**`,
            value: `${(j.V > 0) ? `\nVerified: ${j.V}` : ""}${(j.DQ > 0) ? `\nDisqualified: ${j.DQ}` : ""}${(j.Pending > 0) ? `\nPending: ${j.Pending}` : ""}${special}`
        })
    }
    return fields.slice(0,20); // could go to 25 but i really hate how long these get
}





async function buildHelpEmbed(judge, admin, arg){
    const commandsPerPage = 15;
    const fields = await reorder(await commands(judge && arg == "j", admin && arg == "a"));
    const count = Math.ceil(fields.length / commandsPerPage);
    const embeds = [];
    for (i = 0; i < count; i++){
        const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle(`Click here for a complete list of commands, their descriptions, and how to use them!`)
        .setURL('https://github.com/WyvernElement/Nohit-Bot/blob/master/README.md')
        .setDescription(((judge && arg != "j")
            ? "Use `!help j` for a list of judging commands!"
            : " ") + ((admin && arg != "a")
            ? "\nUse `!help a` for a list of admin commands!"
            : " ")
    )
        .addFields(fields.slice(commandsPerPage * i, commandsPerPage * i + commandsPerPage))
        .setFooter({text: `Page ${i + 1} of ${count}`});
        embeds.push(embed);
    }
    return embeds;
}

async function reorder(fields){
    const order = [
        "submit",                   "review",               "config",
        "requestreview",            "judgerecomment",       "lockcommands",
        "removerequest",            "completejourney",      "createdifficulty",
        "lookup",                   "ignorejourney",        "modifydifficulty",
        "progress",                 "delete",               "addboss",
        "remaining",                "addalias",             "modifyboss",
        "changerole",               "removealias",          "copydifficulty",
        "document",                 "addtitle",             "togglemisc",
        "lookupdq",                 "removetitle",          "associaterole",
        "recomment",                "grantrole",            "associatespecialrole",
        "journeycomment",           "revokerole",           "addreviewchannel",
        "playlist",                 "modifyboss",           "remove",
        "overview",                 "addjudge",             "port",
        "profile",                  "removejudge",          "astra",
        "leaderboard",              "setjudgealiases",      "setup",
        "catalogue",                "togglesubmissions",
        "cataloguedqs",             "allowmodifier",
        "catalogueall",             "togglemodifier",
        "dqblacklist",
        "queue",
        "random",
        "timeline",
        "veterans",
        "aliases",
        "nohitstats"
    ];
    const reorder = order;
    for (const item of fields){
        const index = order.indexOf(item.name.split(" ")[0]);
        if (index === -1){
            item.value = "No index provided"
            reorder.push(item);
        }
        else{
            reorder[index] = item;
        }
    }
    return reorder.filter((e) => e.name);
}

async function commands(judge, admin){
    const folder = "../commands/" + (judge ? "judging/" : "") + (admin ? "admin/" : "");
    const commandDir = path.join(__dirname, folder);
    const fields = [];
    for (const dir of fs.readdirSync(commandDir)){
        let name = path.parse(path.join(commandDir, dir)).name
        const blacklist = ["admin", "judging", "help", "joke"]
        if (!blacklist.includes(name)){
            const command  = require(folder + name);
            if (getAliases(name)){
                name += " - " + [...getAliases(name)].join(", ")
            }
            fields.push({
                name: name,
                value: command.Description ?? "No description provided",
                inline: true
            });
        }
    }
    return fields;
}





async function buildStatsEmbed(journeyStats, timeStats, nohitStats){
    const embed = new EmbedBuilder()
    .setColor(0x00ffff)
    .setTitle(`Nohit Submission Stats`)
    .setDescription(`Statistics for the current nohit database`)
    .addFields(
        { name: "Journey Stats", value: journeyStats, inline: true },
        { name: "Time Stats", value: timeStats, inline: true },
        { name: "Nohit Stats", value: nohitStats, inline: true });
    return embed;
}


async function pageButtons(page, total, id){
    if (total < 2){
        return;
    }
    return [new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`${id}:back`)
            .setLabel("Back")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page <= 0),
        new ButtonBuilder()
            .setCustomId(`${id}:next`)
            .setLabel("Next")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page >= total - 1)
    )];
}


async function buildAliasesEmbeds(standard, difficulty, aliasV){
    let fields = await aliasFields(difficulty, aliasV);
    let embeds = [];
    let i = 1;
    for(const field of fields){
        const embed = new EmbedBuilder()
            .setColor(0x00ffff)
            .setTitle(`Boss aliases for ${standard}`)
            .setDescription(`Aliases are not case sensitive. The original names will also work.`)
            .addFields(field)
            .setFooter({text: `Page ${i} of ${fields.length}`});
        i++;
        embeds.push(embed);
    }
    return embeds;
}

async function aliasFields(rDifficulty, aliasV){
    const sortedBosses = rDifficulty.bosses.sort((a, b) => compareBosses(a, b));
    let aliases = [...aliasV];
    let fields = [];
    for (const boss of sortedBosses){
        const filtered = aliases.filter(([key, value]) => value === boss.name).map(([key]) => key);
        const fstring = filtered.join(", ");
        fields.push({
            name: `${boss.textName}`,
            value: (filtered.length > 0) ? fstring : "This boss has no aliases! </3",
            inline: true
        })
        
    }
    let splits = [];
    for(let i = 0; i < sortedBosses.length; i += 15){
        splits.push(fields.slice(i, i + 15));
    }
    return splits;
}

function compareBosses(a, b){
    let aorder = Number(a.progressionOrder);
    aorder = Number.isFinite(aorder) ? aorder : Number.POSITIVE_INFINITY;
    let border = Number(b.progressionOrder);
    border = Number.isFinite(border) ? border : Number.POSITIVE_INFINITY;
    return aorder - border;
}





async function buildBoardEmbed(totalNohits, verifiedNohits, page, id){
    if (!Number.isFinite(page)){
        page = undefined;
    }
    const embed = new EmbedBuilder()
    .setColor(0xFFD700)
    .setTitle(`Leaderboard`)
    .setDescription("Use `!lb #` or `!lb <user id>` to see any page of the leaderboard or another user's position!")
    .addFields(boardFields(totalNohits, verifiedNohits, page, id))
    .setFooter({text: "Better get to nohitting!"});
    return embed;
}

function boardFields(total, verified, page, id){
    const pageLength = 15;
    const offset = page
        ? { t: Math.min(--page, Math.ceil(total.length / pageLength) - 1) * pageLength,
            v: Math.min(page, Math.ceil(total.length / pageLength) - 1) * pageLength }

        : { t: Math.floor(total.findIndex(e => e[0] === id) / pageLength) * pageLength,
            v: Math.floor(verified.findIndex(e => e[0] === id) / pageLength) * pageLength,
        };

    let totalPage = "";
    for (let i = offset.t; i < offset.t + pageLength; i++){
        if(total.length <= i){
            break;
        }
        const num = total[i][1].T;
        const userId = total[i][0];
        if (userId === id){
            totalPage += `**${i + 1}. ${emoji(i + 1)} :star: <@${userId}> - [${num}]\n**`;
        }
        else{
            totalPage += `${i + 1}. ${emoji(i + 1)} <@${userId}> - *[${num}]*\n`;
        }
    }
    let verifiedPage = "";
    for (let i = offset.v; i < offset.v + pageLength; i++){
        if(verified.length <= i){
            break;
        }
        const num = verified[i][1].V;
        const userId = verified[i][0];
        if (userId === id){
            verifiedPage += `**${i + 1}. ${emoji(i + 1)} :star: <@${verified[i][0]}> - [${num}]**\n`;
        }
        else{
            verifiedPage += `${i + 1}. ${emoji(i + 1)} <@${verified[i][0]}> - *[${num}]*\n`;
        }
    }

    const fields = [
        {
            name: "Total nohits submitted",
            value: totalPage,
            inline: true
        },
        {
            name: "Total nohits verified",
            value: verifiedPage,
            inline: true
        }
    ]

    return fields;
}

function emoji(value){
    if (value > 500){
        return "";
    }
    else if (value > 250){
        return ":beginner:";
    }
    else if (value > 200){
        return ":sparkling_heart:";
    }
    else if (value > 150){
        return ":stars:";
    }
    else if (value > 100){
        return ":cloud_lightning:";
    }
    else if (value > 90){
        return ":dvd:";
    }
    else if (value > 80){
        return ":cd:";
    }
    else if (value > 70){
        return ":dvd:";
    }
    else if (value > 60){
        return ":up:";
    }
    else if (value > 50){
        return ":ribbon:";
    }
    else if (value > 40){
        return ":mirror_ball:";
    }
    else if (value > 30){
        return ":magic_wand:";
    }
    else if (value > 20){
        return ":reminder_ribbon:";
    }
    else if (value > 15){
        return ":phoenix:";
    }
    else if (value > 10){
        return ":gem:";
    }
    else if (value > 5){
        return ":heart_on_fire:";
    }
    switch (value){
        case 5:
        case 4:
            return ":dizzy:";
        case 3:
            return ":third_place:";
        case 2:
            return ":second_place:";
        case 1:
            return ":first_place:";
    }
}

module.exports = {buildNohitEmbed, buildCatalogueEmbed, buildOverviewEmbed, buildHelpEmbed, buildStatsEmbed, buildAliasesEmbeds, buildBoardEmbed, pageButtons};