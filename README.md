# Nohit Bot
##### A Discord bot to track your server's gaming challenges.

## Using Nohit Bot

### Adding Nohit Bot to your Discord server:
When Nohit Bot is added to a Discord server, it will need the following permissions:
- Attach Files
- Read Message History
- Send Messages
- Manage Messages
- Manage Roles
- Use External Emojis

Following adding the bot to the server, an admin will need to run the config command.
```
!config [submissions] [submissions log] [journey log] [bot commands] [queue] [backups]
```
Each parameter is a channel. The submissions channel is where nohits are submitted. The bot logs these submissions in the submissions log channel, and journeys in the journey log channel. Bot commands are to be used in the bot commands channel. The nohit queue is stored in the queue channel. The bot will send a backup of the server's data each week in the backups channel.

We also recommend that admins set up difficulties, bosses, and roles before opening up bot use for general server membership.


### Nohit Bot for Players:
Nohit Bot allows players to submit recordings of challenge runs to server staff for verification, often eventually granting a role in the server.
It also allows players to view others' runs and "journeys", collections of runs on a particular difficulty

These functions are used by running the commands listed below:

```
!submit [difficulty] [boss] [link] [comment]
(!s)
```
Submits a nohit to server staff. ```comment``` is an optional comment that users can add to their runs. Links must be from YouTube or BiliBili, other sites are not supported at this time.
```
!lookup [difficulty] [boss] [user]
!lookup [id]
(!l)
```
Displays a specific nohit. Users can either lookup by the nohit's id, or by the difficulty, boss, and submitting player. If no user is specified, the bot will assume the user running the command.
```
!progress [difficulty] [user]
!progress [id]
(!p)
```
Displays the progress of a user's journey. Users can either use the journey id, or by the difficulty and submitting player. If no user is specified, the bot will assume the user running the command.
```
!timeline [difficulty] [user]
!timeline [id]
(!t)
```
Like progress, but sorted by the time each nohit was submitted.
```
!remaining [difficulty] [user]
!remaining [id]
(!rem)
```
Displays the remaining bosses for the given journey.
```
!catalogue [difficulty] [boss] [quantity]
(!cat)
```
Displays the ```quantity``` most recent VERIFIED nohits for the given ```difficulty``` and ```boss```. Defaults to 5 if no ```quantity``` is specified, maximum is 25. Either ```difficulty``` or ```boss``` may be omitted as well to see all nohits for the other parameter.
```
!catalogueall [difficulty] [boss] [quantity]
(!catall)
```
Like catalogue, but displays all nohits, not just verified ones.
```
!recomment [id] [new comment]
(!rc, !rewritecomment)
```
Changes the comment on a submitted nohit. Users may only recomment their own nohits.
```
!journeycomment [id] [comment]
(!jc)
```
Adds a comment to or changes a comment on a journey. Users may only comment on their own journeys.
```
!playlist [id] [link]
!playlist [difficulty] [link]
(!pl, !addplaylist)
```
Links a playlist to a journey. Links must be from YouTube or BiliBili. Users can only add playlists to their own journeys.
```
!requestreview [id] [judge] [reason]
!requestreview [difficulty] [boss] [judge] [reason]
(!rr)
```
Requests a review for the specified nohit. If a ```judge``` is specified, the bot will ping them. The bot will also display the user's ```reason``` for requesting. Users may only request review for their own nohits.
```
!removerequest [id]
!removerequest [difficulty] [boss]
(!rrr)
```
Removes a review request. Users may only remove their own requests. Judges can remove any request.
```
!queue
(!q)
```
Displays the current nohit judging queue.
```
!random [difficulty] [boss] [verification]
(!rand)
```
Displays a random nohit that fits the parameters! All parameters are optional.
```
!aliases [difficulty]
```
Displays a list of aliases for all bosses on a difficulty.
```
!lookupdq [id]
!lookupdq [difficulty] [boss] [user]
(!ldq)
```
Like lookup, but specifically accesses previously disqualified nohits.
```
!cataloguedqs [difficulty] [boss] [quantity]
(!catdq)
```
Like catalogue, but displays only previously disqualified nohits.
```
!dqblacklist [id]
!dqblacklist [difficulty] [boss]
!dqblacklist [optout | optin]
```
Removes the specified nohits from the disqualification log. Opting out removes all of your nohits and stops future ones from being logged. Opting back in will make your future nohits logged again.
```
!overview [user]
(!o)
```
Displays information about ALL nohit journeys a user has submitted. When no user is specified, the bot will assume the user running the command.
```
!profile [user]
```
Similar to overview, but looks nicer and each user can customize their profile.
```
!nohitstats
(!stat, !stats)
```
Displays statistics about all nohits submitted to the server.
```
!leaderboard
(!lb)
```
Displays a ranking of who has submitted the most nohits and the most verified nohits.
```
!help
(!h)
```
Links this page.

### Nohit Bot for Judges:

Judges can review and give verdict on the runs submitted by players. The following commands relate to judging nohits.

```
!review [id | next] [verdict] [comment]
!review undo
(!r)
```
Reviews a nohit, sending a DM to the submitter with the verdict and comment. Finds the nohit by ID, or if "next" is used, the next nohit in the journey being reviewed.

Acceptable verdicts are
```v, verified, real``` for verification and ```dq, disqualified, d, fake``` for disqualification.

Accidentally reviewed the wrong nohit? Use the undo parameter to reverse your mistake.


```
!judgerecomment [id] [comment]
(!jr, !jrecomment)
```
Replaces the comment on a nohit review with the new comment

```
!delete [id]
(!d)
```
Completely deletes a nohit from the database.

```
!ignorejourney [id]
!ignorejourney [user] [difficulty]
(!ij, !ignore)
```
Ignores a journey, removing it from the queue and preventing it from being readded.

```
!addalias [boss] [aliases]
(!aa)
```
Creates aliases for the specified boss that can be used to look them up.
```
!removealias [alias]
(!ra)
```
Removes the specified alias.
```
!grantrole [user] [difficulty] [boss]
(!gr)
```
Gives the specified user the role associated with the difficulty (or difficulty and boss).
```
!revokerole [user] [difficulty] [boss]
(!rvr)
```
Removes from the specified user the role associated with the difficulty (or difficulty and boss).
```
!addjudge [user] [name] [emoji] [quote]
```
Adds the user as a judge under the name listed. Associates the specified emoji with them, adds their quote.
```
!removejudge [user]
```
Removes the user as a judge.
```
!modifyboss [difficulties] [boss] [progression order] [image]
(!mb)
```
Modifies boss information. If listed, changes the progression order and image of the boss.
```
!allowmodifier [difficulty] [modifiers]
```
Allows specified modifiers to be submitted with the specified difficulty.

```
!togglemodifier [difficulty] [modifiers]
(!tmod)
```
Toggles whether journeys on the specified difficulty award the specified modifier role.

```
!setjudgealiases [user] [aliases]
(!sja)
```
Sets aliases for the listed judge.

```
!togglesubmissions [difficulty | "all"]
(!ts)
```
Toggles submissions for the listed difficulties. If "all" is used, toggles ALL nohit submissions for the server.

### Nohit Bot for Server Admins:

Admins can configure the bot and manage the server's difficulties, bosses, and roles. The following commands are available to server admins:

```
!config [submissions] [submissions log] [journey log] [bot commands] [queue] [backups]
```
Sets the channels used by the bot. See the setup instructions above for what each channel is used for.
```
!lockcommands
```
Locks ALL commands so they can only be used by server admins / nohit judges.
```
!addreviewchannel [bias] [review channel]
(!arc)
```
Connects a review channel to a mod bias. Review requests associated with that bias go to the corresponding channel.
```
!createdifficulty [name] [abbreviation] [is modifier] [bias] [emoji]
(!cd)
```
Creates a new difficulty with a name and abbreviation. ```is modifier``` determines whether the difficulty is a base difficulty or a modifier. The bias must match a review channel already added with ```addreviewchannel```. If the emoji is from another server, use the format ```<:name|:id>``` so it will save properly.
```
!copydifficulty [name] [abbreviation] [bias] [emoji] [source]
(!cpd)
```
Creates a new base difficulty by copying the bosses, special bosses, and allowed modifiers from the specified source difficulty.
```
!modifydifficulty [difficulty] [new abbreviation] [new emoji]
(!md)
```
Changes the abbreviation and emoji associated with a difficulty.
```
!addboss [difficulty] [boss identifier] [progression order] [boss name]
(!ab)
```
Adds a boss to an existing base difficulty. If no boss identifier is included, one will be generated from the boss name. The boss name may contain spaces.
```
!togglemisc [difficulty]
!togglemisc [difficulty] [boss] [emoji]
(!tm)
```
Toggles whether completed journeys on a difficulty, or nohits of a specific boss, appear in the miscellaneous queue as opposed to the normal one. An emoji is required when marking a boss as special.
```
!associaterole [list role id] [display role id] [difficulty]
(!ar)
```
Connects two roles to a difficulty. The display role is shown when a user selects that difficulty with ```changerole```; the list role is kept otherwise.
```
!associatespecialrole [list role id] [display role id] [boss] [difficulty]
(!asr)
```
Connects a list role and a display role to a special boss. A specific difficulty can also be included.
```
!remove [difficulty] [boss]
```
Deletes a difficulty, or a boss from a difficulty.
```
!port [original user id] [new user id]
```
Moves all nohit information from one user to another. The destination account must have no existing nohits.

