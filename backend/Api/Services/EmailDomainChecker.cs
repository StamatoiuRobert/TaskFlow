using DnsClient;

namespace Api.Services;

/// <summary>
/// Asks DNS whether an email address's domain can receive mail, to catch typos like "gmail.con"
/// when someone signs up. It doesn't prove the mailbox itself exists: only sending an email can.
/// </summary>
public class EmailDomainChecker(ILookupClient dns, ILogger<EmailDomainChecker> logger)
{
    /// <summary>
    /// False only when DNS clearly says the domain takes no mail. If DNS itself fails (a timeout,
    /// a server error), this returns true: a DNS hiccup shouldn't stop people from signing up.
    /// </summary>
    public async Task<bool> CanReceiveMailAsync(string email, CancellationToken ct)
    {
        var domain = DomainOf(email);
        if (domain.Length == 0) return false;

        try
        {
            var mx = await dns.QueryAsync(domain, QueryType.MX, cancellationToken: ct);
            if (mx.HasError)
            {
                if (mx.Header.ResponseCode == DnsHeaderResponseCode.NotExistentDomain) return false;
                logger.LogWarning("MX lookup for {Domain} failed: {Error}", domain, mx.ErrorMessage);
                return true;
            }

            var exchanges = mx.Answers.MxRecords().Select(r => r.Exchange.Value).ToList();
            if (exchanges.Count > 0)
                // A "null MX" (RFC 7505), a lone record pointing at ".", means the domain takes no mail
                return !exchanges.All(e => e is "." or "");

            // No MX records: mail goes to the domain's own address, if it has one (RFC 5321, 5.1)
            var a = await dns.QueryAsync(domain, QueryType.A, cancellationToken: ct);
            if (a.Answers.ARecords().Any()) return true;
            var aaaa = await dns.QueryAsync(domain, QueryType.AAAA, cancellationToken: ct);
            return aaaa.Answers.AaaaRecords().Any();
        }
        catch (DnsResponseException err)
        {
            logger.LogWarning(err, "DNS lookup for {Domain} failed", domain);
            return true;
        }
    }

    public static string DomainOf(string email) =>
        email[(email.LastIndexOf('@') + 1)..].Trim().TrimEnd('.').ToLowerInvariant();
}
