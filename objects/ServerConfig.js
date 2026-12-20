class ServerConfig{
    guildId;
    submissionChannel;
    submissionLogChannel;
    journeyLogChannel;
    rolesMap;
    nohitQueueChannel;
    databaseBackupChannel;
    botCommandsChannel;
    currentJudgesMessage;
    journeyQueueMessage;
    rrQueueMessage;
    reviewChannels = new Map();
    submissionsAllowed;
    assignableRoles = new Map();
    commandLock;
    profileTitles = new Map();
    setupImported = false;

    constructor(guildId, submissionChannel, submissionLogChannel, journeyLogChannel, botCommandsChannel, nohitQueueChannel, databaseBackupChannel, currentJudgesMessage, journeyQueueMessage, rrQueueMessage) {
        this.guildId = guildId;
        this.reconfigure(submissionChannel, submissionLogChannel, journeyLogChannel, botCommandsChannel, nohitQueueChannel, databaseBackupChannel, currentJudgesMessage, journeyQueueMessage, rrQueueMessage);
        this.submissionsAllowed = true;
        this.commandLock = true;
        this.setupImported = false;
    }

    reconfigure(submissionChannel, submissionLogChannel, journeyLogChannel, botCommandsChannel, nohitQueueChannel, databaseBackupChannel, currentJudgesMessage, journeyQueueMessage, rrQueueMessage){
        this.submissionChannel = submissionChannel;
        this.submissionLogChannel = submissionLogChannel;
        this.journeyLogChannel = journeyLogChannel;
        this.botCommandsChannel = botCommandsChannel;
        this.nohitQueueChannel = nohitQueueChannel;
        this.databaseBackupChannel = databaseBackupChannel;
        this.currentJudgesMessage = currentJudgesMessage;
        this.journeyQueueMessage = journeyQueueMessage;
        this.rrQueueMessage = rrQueueMessage;
    }

    getReview(key){
        if (key){
            return this.reviewChannels.get(this.reviewChannels.keys().find(e => e.includes(key)));
        }
        return undefined;
    }
    getReviewExact(key){
        return this.reviewChannels.get(key);
    }

    parseReview(key){
        return this.reviewChannels.keys().find(e => e.includes(key));
    }

    getReviews(){
        return Array.from(this.reviewChannels.values());
    }

    checkReview(token){
        if (this.reviewChannels.values().find(e => e.includes(token))){
            return true;
        }
        return false;
    }

    addReviewChannel(bias, id, qid, rrid){
        this.reviewChannels.set(bias, { ID: id, Queue: qid, RR: rrid });
    }

    removeReviewChannel(bias){
        this.reviewChannels.delete(bias);
    }

    toggleSubmissions(){
        this.submissionsAllowed = !this.submissionsAllowed;
    }

    allowRoles(difficulty, role1, role2){
        this.assignableRoles.set(difficulty, {base: role1, display: role2});
    }

    lockCommands(bool){
        this.commandLock = Boolean(bool) ?? !this.commandLock; 
    }

    addTitle(name, color, condition){
        this.profileTitles.set(name, { color, type: condition.type, value: condition.value, fancy: condition.fancy });
    }

    findTitle(token){
        return this.profileTitles.keys().toArray().find(e => e.toLowerCase().includes(token.toLowerCase()));
    }

    getTitles(){
        return this.profileTitles.entries().toArray();
    }

    getTitleColor(token){
        return this.profileTitles.get(token)?.color;
    }

    removeTitle(key){
        this.profileTitles.delete(key);
    }
}

module.exports = {ServerConfig};