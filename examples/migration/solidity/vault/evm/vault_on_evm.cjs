#!/usr/bin/env node
/* vault_on_evm.cjs: runs ../sources/Vault.sol itself on an in-process EVM,
   with the calls of the two LPS scenarios (vault.le and vault_oracle.le), and
   prints the state after each call, to compare with LPS2's runs.

     node examples/migration/solidity/vault/evm/vault_on_evm.cjs            (from the LPS2 root)

   Deploys FixedFeed(2), then Vault(<the feed's address>), from an account
   named "deployer". Every call is from the account "alice", except
   report(1), which the deployer sends to the feed. Accounts are addresses
   derived from their names (the last 20 bytes of keccak256 of the name).

   Needs solc (solc-js 0.8.26) and @ethereumjs/vm 10: from LPS2's
   build/evm/node_modules (`npm i --prefix build/evm solc@0.8.26
   @ethereumjs/vm@10 @ethereumjs/common@10 @ethereumjs/util@10`), or from the
   folders named by LPS_SOLC_MODULES and LPS_EVM_MODULES; solc is also found
   in LE2's migration/solidity/node_modules when LPS_LE2_LIB names LE2. */
'use strict';
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const EVM_DEFAULT = path.join(__dirname, '..', '..', '..', '..', '..', 'build', 'evm', 'node_modules');
function from(env, name) {
  const le2 = process.env.LPS_LE2_LIB && path.join(process.env.LPS_LE2_LIB, 'migration', 'solidity', 'node_modules');
  for (const d of [process.env[env], EVM_DEFAULT, le2].filter(Boolean)) {
    try { return createRequire(path.join(d, 'x.js'))(name); } catch { /* next */ }
  }
  console.error(`vault_on_evm: ${name} not found (set ${env})`); process.exit(3);
}
const solc = from('LPS_SOLC_MODULES', 'solc');
const vmMod = from('LPS_EVM_MODULES', '@ethereumjs/vm');
const util = from('LPS_EVM_MODULES', '@ethereumjs/util');
const common = from('LPS_EVM_MODULES', '@ethereumjs/common');
const sha3 = from('LPS_EVM_MODULES', '@noble/hashes/sha3.js');
const keccak = (b) => Buffer.from(sha3.keccak_256(Uint8Array.from(b)));

const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const input = { language: 'Solidity',
  sources: { 'Vault.sol': { content: read('../sources/Vault.sol') }, 'FixedFeed.sol': { content: read('FixedFeed.sol') } },
  settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['evm.bytecode.object'] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (out.errors || []).filter((e) => e.severity === 'error');
if (errors.length) { errors.forEach((e) => console.error(e.formattedMessage)); process.exit(1); }

const word = (n) => BigInt(n).toString(16).padStart(64, '0');
const selector = (sig) => keccak(Buffer.from(sig)).toString('hex').slice(0, 8);
const account = (name) => util.createAddressFromString('0x' + keccak(Buffer.from(name)).toString('hex').slice(24));

async function run(title, steps) {
  const vm = await vmMod.createVM({ common: new common.Common({ chain: common.Mainnet, hardfork: 'cancun' }) });
  const deployer = account('deployer'), alice = account('alice');
  const deploy = async (bytecode, args) =>
    (await vm.evm.runCall({ caller: deployer, data: Buffer.from(bytecode + args, 'hex'), gasLimit: 30000000n })).createdAddress;
  const feed = await deploy(out.contracts['FixedFeed.sol'].FixedFeed.evm.bytecode.object, word(2));
  const vault = await deploy(out.contracts['Vault.sol'].Vault.evm.bytecode.object, feed.toString().slice(2).padStart(64, '0'));
  const call = async (caller, to, sig, arg) => {
    const r = await vm.evm.runCall({ caller, to, gasLimit: 30000000n, data: Buffer.from(selector(sig) + word(arg), 'hex') });
    return r.execResult.exceptionError ? 'reverts' : 'succeeds';
  };
  const getter = async (fn) => {
    const r = await vm.evm.runCall({ caller: deployer, to: vault, gasLimit: 1000000n,
      data: Buffer.from(selector(fn + '(address)') + alice.toString().slice(2).padStart(64, '0'), 'hex') });
    return BigInt('0x' + Buffer.from(r.execResult.returnValue).toString('hex')).toString();
  };
  console.log(title);
  for (const [fn, v] of steps) {
    const outcome = fn === 'report'
      ? await call(deployer, feed, 'report(uint256)', v)
      : await call(alice, vault, `${fn}(uint256)`, v);
    const who = fn === 'report' ? 'feed: report' : `alice: ${fn}`;
    console.log(`  ${who}(${v}) ${outcome}; collateral(alice) = ${await getter('collateral')}, debt(alice) = ${await getter('debt')}`);
  }
}

(async () => {
  await run('vault.le, scenario one:', [['deposit', 100], ['deposit', 50]]);
  await run('vault_oracle.le, scenario one:', [['deposit', 100], ['borrow', 90], ['borrow', 150], ['report', 1], ['deposit', 200], ['borrow', 60]]);
  console.log(`(solc ${String(solc.version()).split('+')[0]}, Cancun)`);
})();
