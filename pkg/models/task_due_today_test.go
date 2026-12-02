// Vikunja is a to-do list application to facilitate your life.
// Copyright 2018-present Vikunja and contributors. All rights reserved.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

package models

import (
	"testing"
	"time"

	"code.vikunja.io/api/pkg/db"
	"code.vikunja.io/api/pkg/i18n"
	"code.vikunja.io/api/pkg/notifications"
	"code.vikunja.io/api/pkg/user"

	"github.com/stretchr/testify/require"
)

func TestDueTodayEmailLocalDay(t *testing.T) {
	db.LoadAndAssertFixtures(t)
	s := db.NewSession()
	defer s.Close()

	_, err := s.Table("users").Where("id = ?", 1).Update(map[string]any{
		"timezone": "Europe/Madrid", "email_reminders_enabled": true, "overdue_tasks_reminders_time": "09:00",
	})
	require.NoError(t, err)

	loc, err := time.LoadLocation("Europe/Madrid")
	require.NoError(t, err)
	day := time.Date(2026, 10, 25, 0, 0, 0, 0, loc)
	u := &user.User{ID: 1}
	for i, input := range []struct {
		title string
		due   time.Time
		done  bool
	}{
		{"Before today", day.Add(-time.Second), false},
		{"First task", day, false},
		{"Last task", day.AddDate(0, 0, 1).Add(-time.Second), false},
		{"Tomorrow", day.AddDate(0, 0, 1), false},
		{"Already done", day.Add(time.Hour), true},
	} {
		task := &Task{Title: input.title, ProjectID: 1, DueDate: input.due.UTC(), Done: input.done}
		require.NoError(t, task.Create(s, u), "task %d", i)
	}

	now := time.Date(2026, 10, 25, 9, 0, 0, 0, loc)
	emails, err := findDueTodayEmails(s, now)
	require.NoError(t, err)
	require.Len(t, emails, 1)
	require.Len(t, emails[1].tasks, 2)

	i18n.Init()
	opts, err := notifications.RenderMail(emails[1].ToMail("es-ES"), "es-ES")
	require.NoError(t, err)
	require.Equal(t, "Tareas que vencen hoy", opts.Subject)
	require.Contains(t, opts.Message, "First task")
	require.Contains(t, opts.Message, "Last task")
	require.NotContains(t, opts.Message, "Tomorrow")

	_, err = s.Table("users").Where("id = ?", 1).Update(map[string]any{"email_reminders_enabled": false})
	require.NoError(t, err)
	emails, err = findDueTodayEmails(s, now)
	require.NoError(t, err)
	require.Empty(t, emails)
}
