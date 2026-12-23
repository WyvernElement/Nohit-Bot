const DiscordService = require("../../service/DiscordService.js");
const ModerationService = require("../../service/ModerationService.js");

async function run(message, args, client, user) {
    let emode = 0;
    let maso = 0;
    let dupemode = 0;
    let dupemaso = 0;

    for (const [userId, value] of await message.guild.members.fetch()){
        const roles = value.roles.cache.keys();
        if (roles.some(e => ['1574254588499071056', '1577455432883118301'].includes(e))){
            if (await ModerationService.grantUserRole(message.guildId, userId, 'Eternity')){
                emode++;
                const roles = await ModerationService.getAssignableRoles(message.guildId);
                let member = await ModerationService.getUser(message.guildId, userId);
                await DiscordService.displayRole(message.guildId, member, 'Eternity', roles);
            }
            else{
                dupemode++;
            }
        }
        if (roles.some(e => ['1577455243203969134', '1574255267896623154'].includes(e))){
            if (await ModerationService.grantUserRole(message.guildId, userId, 'Masochist')){
                maso++;
                const roles = await ModerationService.getAssignableRoles(message.guildId);
                let member = await ModerationService.getUser(message.guildId, userId);
                await DiscordService.displayRole(message.guildId, member, 'Masochist', roles);
            }
            else{
                dupemaso++;
            }
        }
    }

    return message.reply(`Recorded ${emode} Eternity completions and ${maso} Masochist completions, plus ${dupemode} Eternity and ${dupemaso} Masochist roles already awarded.`);
}

module.exports = {
    run
};
