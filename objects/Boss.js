class Boss{
    name; //no spaces
    textName; //has spaces
    progressionOrder;
    special;
    emoji;
    iconUrls;

    constructor(nameID, progressionOrder, canonicalName, special, emoji, icons){
        this.name = nameID;
        this.textName = canonicalName;
        this.progressionOrder = progressionOrder;
        this.special = special ?? false;
        this.emoji = emoji;
        this.iconUrls = icons ?? [];
    }

    reOrder(newOrder){
        this.progressionOrder = newOrder;
    }
}

module.exports = {Boss}