const NohitService = require("../../service/NohitService.js");

const Description = "Moves all the information associated with one user to a different user.";

async function parseUser(value, client) {
    if (!value) {
        return undefined;
    }
    const mention = String(value).match(/^<@(\d+)>$/);
    if (mention) {
        return mention[1];
    }
    if (/^\d+$/.test(value)) {
        if (await client.users.fetch(value).catch(() => false)){
            return value;
        }
    }
    return undefined;
}

async function parseArgs(args, guild, client){
    const oldId = await parseUser(args[0], client);
    const newId = await parseUser(args[1], client);
    if (!oldId || !newId){
        return { id: true };
    }
    if (!NohitService.userData.checkUser(guild, oldId)){
        return { missing: true };
    }

    const user = NohitService.userData.getUser(guild, oldId);
    const newUser = NohitService.userData.getUser(guild, newId);

    return { ID: newId, OldID: oldId, User: user, newUser: newUser };
}

async function run(message, args, client, user){
    if (args.length < 2){
        return message.reply("Usage: `!port <original user id> <new user id> <'replaceold' (optional)>`\nExample: `!port 1234567890 0987654321`");
    }
    const parse = await parseArgs(args, message.guildId, client);
    if (parse.id){
        return message.reply("One or both of those IDs are invalid.");
    }
    if (parse.missing){
        return message.reply("The user you're trying to port from doesn't even have an account here lol");
    }
    if (args[2] === 'replaceold'){
        const result = await NohitService.mergeUserData(message.guildId, parse.User, parse.newUser, false);
        return message.reply(`**Successfully transferred all information related to <@${parse.OldID}> to <@${parse.ID}>.\nOld nohits were replaced, with ${result.deletes} deletions.\nUpdated ${result.nohits} nohits across ${result.journeys} journeys.**`);
    }
    /*else if (args[2] === 'replacenew'){
        const result = await NohitService.mergeUserData(message.guildId, parse.newUser, parse.User, true);
        return message.reply(`**Successfully transferred all information related to <@${parse.OldID}> to <@${parse.ID}>.\nNew nohits were replaced, with ${result.deletes} deletions.\nUpdated ${result.nohits} nohits across ${result.journeys} journeys.**`);
    }*/ // Doesn't work but is probably useless anyways
    else if (parse.newUser.OwnedNohits.size > 0){
        return message.reply("Information can only be ported to an empty account.");
    }
    else{
        const result = await NohitService.portUserData(message.guildId, parse.User, parse.ID);
        if (!result){
            return message.reply("Original account has no nohits!");
        }

        return message.reply(`**Successfully transferred all information related to <@${parse.OldID}> to <@${parse.ID}>.\nUpdated ${result.nohits} nohits across ${result.journeys} journeys.**`);
    }
}

module.exports = {
    run,
    Description
}
