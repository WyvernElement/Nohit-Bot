const NohitService = require("../../service/NohitService.js");

const Description = "Moves all the information associated with one user to a different user.";

function parseArgs(args, guild){
    const oldId = args[0]?.replace(/<@|>/g, "");
    if (!Number.isFinite(Number(oldId))){
        return undefined;
    }
    const user = NohitService.userData.getUser(guild, oldId);
    const id = args[1]?.replace(/<@|>/g, "");
    const newUser = NohitService.userData.getUser(guild, id);
    if (user && Number.isFinite(Number(id))){
        return { ID: id, OldID: oldId, User: user, newUser: newUser };
    }
    return undefined
}

async function run(message, args, client, user){
    const parse = parseArgs(args, message.guildId);
    if (!parse){
        return message.reply("Usage: `!port <original user id> <new user id>`\nExample: `!port 1234567890 0987654321`");
    }
    if (parse.newUser.OwnedNohits.size > 0){
        return message.reply("Information can only be ported to an empty account.");
    }

    await NohitService.portUserData(message.guildId, parse.User, parse.ID);

    return message.reply(`Successfully transferred all information related to <@${parse.OldID}> to <@${parse.ID}>.`);
}

module.exports = {
    run,
    Description
}
