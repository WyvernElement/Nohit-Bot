const Description = "Returns a link to Bronze's list of all nohit veterans.";

async function run(message, args, client, user){
    return message.reply(user.getResponse("v"));
}

module.exports = {
    run,
    Description
}
