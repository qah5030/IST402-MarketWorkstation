import {test,expect} from '@playwright/test';
test('fixture backtest shows signals, performance and fills',async({page})=>{
 await page.goto('/'); await page.getByRole('combobox',{name:'Data view'}).selectOption('demo');
 await expect(page.getByRole('heading',{name:'DEMO 1m',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Backtest current data',exact:true}).click();
 await expect(page.getByText('$10,028.79',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Backtest order ledger'})).toBeVisible();
 await page.getByRole('button',{name:'Replay stored bars',exact:true}).click();
 await expect(page.getByText(/Replaying prefix/)).toBeVisible();
 await page.getByRole('button',{name:'Exit replay',exact:true}).click();
 await expect(page.getByText(/180 candles/)).toBeVisible();
});
test('feed interruption and recovery is visible',async({page})=>{
 await page.goto('/'); await page.getByRole('button',{name:'Test feed disconnect',exact:true}).click();
 await expect(page.getByText('unavailable (test disconnect)',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Reconnect feed',exact:true}).click();
 await expect(page.getByRole('button',{name:'Test feed disconnect',exact:true})).toBeVisible();
});
test('missing audio provider fails without claiming a live session',async({page})=>{
 await page.goto('/'); await page.getByRole('button',{name:'Connect mic',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('OpenAI key required');
 await expect(page.getByText('◉ Live audio · Disconnected',{exact:true})).toBeVisible();
});
