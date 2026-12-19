import {test,expect} from "@playwright/test"
test("导航、库存和离线启动",async({page,context})=>{
 page.on("pageerror",e=>{throw e})
 await page.goto("./")
 await expect(page.locator("#homeAddBtn")).toBeVisible()
 await page.locator("[data-system]").first().click()
 await expect(page.locator("#appContent")).toContainText("家具家电")
 await page.evaluate(async()=>{await navigator.serviceWorker.ready})
 await context.setOffline(true)
 await page.reload()
 await expect(page.locator("#appContent")).toContainText("家具家电")
})
