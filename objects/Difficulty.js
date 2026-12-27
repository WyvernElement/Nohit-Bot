class Difficulty{

    name;
    isModifier;
    bosses;
    specialBosses;
    special;
    isSubmittable;
    bias;
    emoji;

    constructor(name, abbreviation, isModifier, bias, emoji){
        this.name = name;
        this.isModifier = isModifier;
        this.abbreviation = abbreviation;
        this.bosses = [];
        this.specialBosses = [];
        this.special = false;
        this.isSubmittable = true;
        this.allowedModifiers = new Map();
        this.bias = bias;
        this.emoji = emoji;
    }

    toggleSpecial(override){
        this.special = override ?? !this.special;
    }
    
    copyAdd(other){
        if(!this.isModifier){
            for(const boss of other.bosses){
                if(!this.hasBoss(boss)){
                    this.addBoss(boss);
                }
            }
            for(const boss of other.specialBosses){
                if(!this.specialBosses.some(e => e.name === boss)){
                    this.addSpecialBoss(boss);
                }
            }
            for(const [modifier, value] of other.allowedModifiers){
                if(!this.allowsModifier(modifier)){
                    this.addModifier(modifier);
                }
            }
        }
    }
    
    addBoss(boss){
        if(!this.isModifier){
            this.bosses.push(boss);
            return true;
        }
        return false;
    }

    hasBoss(name){
        return this.bosses.some(boss => boss.name === name);
    }

    addSpecialBoss(boss){
        if(!this.isModifier){
            this.specialBosses.push(boss);
            return true;
        }
        return false;
    }

    hasSpecialBoss(name){
        return this.bosses.some(boss => boss.name === name);
    }

    replaceBoss(boss){
        let index = this.bosses.findIndex(e => e.name === boss.name);
        if (index === -1){
            index = this.specialBosses.findIndex(e => e.name === boss.name);
            if (index === -1){
                return { fail: true };
            }
            this.specialBosses[index] = boss;
            return;
        }
        this.bosses[index] = boss;
    }

    removeBoss(name){
        let index = this.bosses.indexOf(name);
        if (index != -1){
            this.bosses.splice(index, 1);
        }
        else{
            index = this.specialBosses.indexOf(name);
            if (index === -1){
                return false;
            }
            this.specialBosses.splice(index, 1);
        }
        return true;
    }

    addModifier(modifier){
        if(!this.isModifier){
            this.allowedModifiers.set(modifier, true);
            return true;
        }
        return false;
    }
    
    removeModifier(modifier){
        if(!this.isModifier){
            this.allowedModifiers.delete(modifier);
            return true;
        }
        return false;
    }

    allowsModifier(modifier){
        if(!this.isModifier){
            return this.allowedModifiers.has(modifier);
        }
        return false;
    }

    modifierGivesRole(modifier){
        return this.allowedModifiers.get(modifier);
    }

    toggleModifierRole(modifier){
        if(this.allowsModifier(modifier)){
            this.allowedModifiers.set(modifier, !this.modifierGivesRole(modifier));
            return this.modifierGivesRole(modifier);
        }
        return null;
    }

    toJSON() {
        return {
            name: this.name,
            isModifier: this.isModifier,
            abbreviation: this.abbreviation,
            bosses: this.bosses,
            specialBosses: this.specialBosses,
            special: this.special,
            isSubmittable: this.isSubmittable,
            bias: this.bias,
            emoji: this.emoji,
            allowedModifiers: this.allowedModifiers instanceof Map
                ? Object.fromEntries(this.allowedModifiers)
                : this.allowedModifiers
        };
    }

}
module.exports = {Difficulty}