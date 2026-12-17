const { buildOverviewEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const Description = "Displays a summary of all nohits the specified user has completed.";

async function run(message, args, client, user){
    let caller;
    const id = args[0]?.replace(/<@|>/g, "");
    if (id && Number.isFinite(Number(id))){
        caller = NohitService.userData.checkUser(message.guildId, args[0]) ? NohitService.userData.getUser(message.guildId, args[0]) : undefined;
    }
    else{
        if (args[0]){
            return message.reply("Who're you after? That's not a person.");
        }
        caller = user;
    }
    if (!caller){
        return message.reply("That's not a user ID!");
    }
    if (caller.OwnedNohits.size === 0){
        if (caller?.ID === user.ID){
            return message.reply("You haven't submitted any nohits yet. Hop to it, love!");
        }
        return message.reply("This user hasn't submitted any nohits yet. They should be ashamed!");
    }
    else{
        const replyPayload = await buildOverviewEmbed(message.guildId, caller);
        return message.reply({embeds: [replyPayload]});
    }
}

module.exports = {
    run,
    Description
}