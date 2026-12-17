# Nohit Bot
##### A Discord bot to track your server's gaming challenges.

## Using Nohit Bot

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


### Nohit Bot for Server Admins:

