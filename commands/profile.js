const { buildProfileEmbed } = require("../discord/embed_builder.js");
const { buildProfileComponents } = require("../discord/components_v2.js");
const NohitService = require("../service/NohitService.js");
const { MessageFlags } = require('discord.js');

const Description = "Displays you or a provided user's nohitter profile!";

async function run(message, args, client, user){
    const target = NohitService.userData.checkUser(message.guildId, args[0]) ? NohitService.userData.getUser(message.guildId, args[0]) : user;
    if (!target.OwnedNohits.size){
        return message.reply("This command can only be used for people who have submitted nohits, sorry.");
    }
    const {Stats: NStats, Top: NTop} = await NohitService.nohitStats(message.guildId);
    const {Top: JTop} = await NohitService.journeyStats(message.guildId);

    const total = NTop.Total.find(e => e[0] === target.ID);
    const verified = NTop.Verified.find(e => e[0] === target.ID);
    const journeys = JTop.find(e => e[0] === target.ID);

    NTop.User = {
        T: total[1].T,
        TR: NTop.Total.indexOf(total),
        V: verified[1].V,
        VR: NTop.Verified.indexOf(verified)
    };

    JTop.User = {
        N: journeys[1].N,
        S: journeys[1].S,
        NR: JTop.indexOf(journeys)
    };

    

    const components = await buildProfileComponents(message.guildId, target, NTop, NStats, JTop);
    const reply = await message.reply({
	components: [components],
	flags: MessageFlags.IsComponentsV2
    });
    reply.profileReferences = {
        guild: message.guildId,
        user: target,
        top: NTop,
        nohits: NStats,
        journeys: JTop
    };

    return reply;
}

module.exports = {
    run,
    Description
}