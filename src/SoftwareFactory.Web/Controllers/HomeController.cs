using Microsoft.AspNetCore.Mvc;

namespace SoftwareFactory.Web.Controllers;

public class HomeController : Controller
{
    public IActionResult Index() => View();
    public IActionResult Calculator() => View();
    public IActionResult Error() => View();
}
