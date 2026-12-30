namespace Api.Models;

public enum FriendshipStatus
{
    Pending, Accepted
};

// A friend request (Pending) or a friendship (Accepted) between two users. One row per pair:
// whoever asked first is the requester.
public class Friendship
{
    public int Id {get; set;}
    public int RequesterId {get; set;}
    public int AddresseeId {get; set;}
    public FriendshipStatus Status {get; set;} = FriendshipStatus.Pending;
    public DateTimeOffset CreatedAt {get; set;} = DateTimeOffset.UtcNow;
    public DateTimeOffset? AcceptedAt {get; set;}
}
