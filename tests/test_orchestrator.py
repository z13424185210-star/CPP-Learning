import importlib.util, json, tempfile, unittest
from pathlib import Path

spec=importlib.util.spec_from_file_location('workflow_runner',Path(__file__).resolve().parents[1]/'orchestrator/run.py')
mod=importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)

class Tests(unittest.TestCase):
    def test_atomic_and_resume_data(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'state.json'; mod.atomic(p,{'status':'RUNNING','sessions':2}); mod.atomic(p,{'status':'PAUSED','sessions':3})
            self.assertEqual(json.loads(p.read_text())['sessions'],3); self.assertFalse(p.with_suffix('.json.tmp').exists())
    def test_windows_transient_replace_lock(self):
        from unittest.mock import patch
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'state.json'; original=mod.os.replace; calls=[]
            def replace_once(source,destination):
                calls.append(1)
                if len(calls)<3: raise PermissionError('temporary Windows sharing violation')
                return original(source,destination)
            with patch.object(mod.os,'replace',side_effect=replace_once): mod.atomic(p,{'preserved':True})
            self.assertTrue(json.loads(p.read_text())['preserved']); self.assertEqual(len(calls),3)
    def test_structured_delivery_cannot_escape_or_overwrite_a_different_base(self):
        from unittest.mock import patch
        with tempfile.TemporaryDirectory() as d:
            tree=Path(d)/'tree'; tree.mkdir()
            payload=Path(d)/'result.json'
            task={'git_head':'expected','allowed':['chapter.tsx'],'outputs':['chapter.tsx'],'input_hashes':{}}
            def response(base,name):
                payload.write_text(json.dumps({'baseCommit':base,'files':[{'path':name,'content':'science'}]}))
            with patch.object(mod,'command',return_value='expected'):
                response('expected','../chapter.tsx')
                with self.assertRaises(ValueError): mod.materialize_delivery(tree,task,payload)
                response('other','chapter.tsx')
                with self.assertRaises(ValueError): mod.materialize_delivery(tree,task,payload)
                response('expected','chapter.tsx')
                mod.materialize_delivery(tree,task,payload)
                self.assertEqual((tree/'chapter.tsx').read_text(),'science')
                with self.assertRaises(ValueError): mod.materialize_delivery(tree,task,payload)
    def test_ownership(self):
        self.assertTrue(mod.owns('src/opening.tsx',['src/opening.tsx']))
        self.assertFalse(mod.owns('src/App.tsx',['src/opening.tsx']))
        self.assertFalse(mod.owns('src-other/x',['src']))
        self.assertTrue(mod.overlaps(['src'],['src/a.tsx']))
        self.assertFalse(mod.overlaps(['src/a.tsx'],['src/b.tsx']))
    def test_budget_boundary(self):
        s=mod.Scheduler.__new__(mod.Scheduler); s.state={'sessions':60,'elapsed_seconds':1}; s.config={'max_sessions':60,'max_hours':4}
        self.assertFalse(s.budget_ok()); s.state={'sessions':2,'elapsed_seconds':14400}; self.assertFalse(s.budget_ok())
    def test_reject_fake_review(self):
        with self.assertRaises(ValueError): mod.validate_report({'passed':True},Path('.'))
    def test_review_does_not_run_repair_evidence_preflight(self):
        from concurrent.futures import Future
        from unittest.mock import Mock

        scheduler=mod.Scheduler.__new__(mod.Scheduler)
        scheduler.phase2_evidence=Mock()
        scheduler.integrate=Mock()
        scheduler.event=Mock()
        scheduler.completed=0
        completed=Future()
        completed.set_result({'exit_code':0,'session_ids':['recorded-session']})
        task={'id':'upgrade-review','worktree':'.','report':'review.json','runs':[],'sessions':[],
              'review_results':[{'passed':True}],'qa_after_repair':{'evidence_scope':'upgrade'}}

        scheduler.done(task,completed)

        scheduler.phase2_evidence.assert_not_called()
        scheduler.integrate.assert_called_once_with(task,Path('.'))
        self.assertEqual(task['status'],'ACCEPTED')
    def test_resource_limit_classification(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'run.jsonl'
            p.write_text(json.dumps({'type':'turn.failed','error':{'message':'You have hit your usage limit.'}}))
            self.assertIn('usage limit',mod.resource_failure(p))
            p.write_text(json.dumps({'type':'turn.failed','error':{'message':'TypeScript build failed'}}))
            self.assertIsNone(mod.resource_failure(p))
    def test_path_guard(self):
        self.assertFalse(mod.within(mod.ROOT.parent)); self.assertTrue(mod.within(mod.ROOT/'src'))

if __name__=='__main__': unittest.main()
