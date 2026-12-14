using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Services;
using Api.Models;

namespace Api.Controllers;

[Authorize]
[ApiController]
[Route("/api/tasks/{taskId:int}/tags")]
public class TagController(int taskId, AppDatabaseContext db): ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    
    

}